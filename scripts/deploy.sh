#!/bin/bash

# Planetary Homeostasis DAO Deployment Script
# Usage: ./deploy.sh --env <environment> [--rollback]

set -e  # Exit on error
set -u  # Exit on undefined variable

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Default values
ENVIRONMENT="staging"
ROLLBACK=false
PROJECT_NAME="planetary-homeostasis-dao"
DOCKER_REGISTRY="your-registry.com"  # Replace with actual registry
AWS_REGION="us-east-1"
ECS_CLUSTER="phd-cluster"
ECS_SERVICE="phd-service"

# Parse arguments
while [[ $# -gt 0 ]]; do
  case $1 in
    --env)
      ENVIRONMENT="$2"
      shift 2
      ;;
    --rollback)
      ROLLBACK=true
      shift
      ;;
    *)
      echo -e "${RED}Unknown option: $1${NC}"
      exit 1
      ;;
  esac
done

# Load environment-specific configs
CONFIG_FILE="scripts/config/${ENVIRONMENT}.env"
if [[ ! -f "$CONFIG_FILE" ]]; then
  echo -e "${RED}Config file $CONFIG_FILE not found${NC}"
  exit 1
fi
source "$CONFIG_FILE"

echo -e "${GREEN}Starting deployment for environment: $ENVIRONMENT${NC}"

# Function to log with timestamp
log() {
  echo -e "$(date '+%Y-%m-%d %H:%M:%S') - $1"
}

# Pre-deployment checks
pre_checks() {
  log "Running pre-deployment checks..."
  
  # Check dependencies
  command -v docker >/dev/null 2>&1 || { echo -e "${RED}Docker not installed${NC}"; exit 1; }
  command -v aws >/dev/null 2>&1 || { echo -e "${RED}AWS CLI not installed${NC}"; exit 1; }
  
  # Run tests
  log "Running tests..."
  cd contracts && npm test
  cd ../backend && npm test
  cd ../frontend && npm test
  cd ../ai-models && python -m pytest scripts/
  
  # Security scan
  log "Running security scans..."
  # Add tools like Trivy or Snyk here
  # trivy image --exit-code 1 $DOCKER_REGISTRY/$PROJECT_NAME-backend:latest
  
  log "Pre-checks passed"
}

# Build and push Docker images
build_and_push() {
  log "Building and pushing Docker images..."
  
  # Build in parallel
  docker build -t $DOCKER_REGISTRY/$PROJECT_NAME-backend:latest -f docker/Dockerfile.backend . &
  docker build -t $DOCKER_REGISTRY/$PROJECT_NAME-frontend:latest -f docker/Dockerfile.frontend . &
  docker build -t $DOCKER_REGISTRY/$PROJECT_NAME-ai:latest -f docker/Dockerfile.ai . &
  docker build -t $DOCKER_REGISTRY/$PROJECT_NAME-assembler:latest -f docker/Dockerfile.assembler . &
  wait
  
  # Push images
  docker push $DOCKER_REGISTRY/$PROJECT_NAME-backend:latest
  docker push $DOCKER_REGISTRY/$PROJECT_NAME-frontend:latest
  docker push $DOCKER_REGISTRY/$PROJECT_NAME-ai:latest
  docker push $DOCKER_REGISTRY/$PROJECT_NAME-assembler:latest
  
  log "Images built and pushed"
}

# Deploy to AWS ECS
deploy_to_ecs() {
  log "Deploying to AWS ECS..."
  
  # Update ECS service
  aws ecs update-service --cluster $ECS_CLUSTER --service $ECS_SERVICE --force-new-deployment --region $AWS_REGION
  
  # Wait for deployment
  aws ecs wait services-stable --cluster $ECS_CLUSTER --services $ECS_SERVICE --region $AWS_REGION
  
  log "ECS deployment completed"
}

# Health checks
health_checks() {
  log "Running health checks..."
  
  # Check backend
  BACKEND_URL="${BACKEND_URL:-http://localhost:3001}"
  if curl -f -s "$BACKEND_URL/api/health" > /dev/null; then
    log "Backend health check passed"
  else
    echo -e "${RED}Backend health check failed${NC}"
    exit 1
  fi
  
  # Check frontend
  FRONTEND_URL="${FRONTEND_URL:-http://localhost:3000}"
  if curl -f -s "$FRONTEND_URL" > /dev/null; then
    log "Frontend health check passed"
  else
    echo -e "${RED}Frontend health check failed${NC}"
    exit 1
  fi
  
  log "All health checks passed"
}

# Rollback function
rollback() {
  log "Rolling back deployment..."
  
  # Revert ECS service to previous task definition
  PREVIOUS_TASK=$(aws ecs list-task-definitions --family $ECS_SERVICE --region $AWS_REGION --sort DESC --max-items 2 | jq -r '.taskDefinitionArns[1]')
  aws ecs update-service --cluster $ECS_CLUSTER --service $ECS_SERVICE --task-definition $PREVIOUS_TASK --region $AWS_REGION
  
  log "Rollback completed"
}

# Post-deployment monitoring
post_deploy() {
  log "Setting up monitoring..."
  
  # Send notification (e.g., Slack)
  curl -X POST -H 'Content-type: application/json' --data '{"text":"PHD Deployment to '$ENVIRONMENT' successful"}' $SLACK_WEBHOOK
  
  # Log to monitoring service
  # Add integrations like DataDog or CloudWatch here
  
  log "Deployment and monitoring setup complete"
}

# Main execution
main() {
  if [[ "$ROLLBACK" == true ]]; then
    rollback
    exit 0
  fi
  
  pre_checks
  build_and_push
  deploy_to_ecs
  health_checks
  post_deploy
  
  echo -e "${GREEN}Deployment to $ENVIRONMENT completed successfully!${NC}"
}

# Run main function
main "$@"
