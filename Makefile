# Planetary Homeostasis DAO Makefile
# Usage: make <target>

.PHONY: help setup test deploy clean entropy-check all

# Default target
help:
	@echo "Available targets:"
	@echo "  setup         - Install all dependencies"
	@echo "  test          - Run all tests"
	@echo "  deploy        - Deploy to staging/production"
	@echo "  clean         - Clean build artifacts"
	@echo "  entropy-check - Validate entropy homeostasis"
	@echo "  all           - Setup, test, and deploy"
	@echo "  contracts     - Build and test smart contracts"
	@echo "  backend       - Build and test backend"
	@echo "  frontend      - Build and test frontend"
	@echo "  ai            - Train and validate AI models"
	@echo "  sensors       - Run sensor simulations"
	@echo "  assemblers    - Test assembler blueprints"

# Variables
NODE_VERSION := 18
PYTHON_VERSION := 3.9
DOCKER_COMPOSE_FILE := docker/docker-compose.yml
ENV_FILE := .env
LOG_FILE := build.log

# Setup dependencies
setup: setup-node setup-python setup-docker
	@echo "Setup complete. Check $(LOG_FILE) for details." >> $(LOG_FILE)

setup-node:
	@echo "Setting up Node.js dependencies..." | tee -a $(LOG_FILE)
	cd contracts && npm install >> $(LOG_FILE) 2>&1
	cd ../backend && npm install >> $(LOG_FILE) 2>&1
	cd ../frontend && npm install >> $(LOG_FILE) 2>&1

setup-python:
	@echo "Setting up Python dependencies..." | tee -a $(LOG_FILE)
	cd ai-models && pip install -r requirements.txt >> $(LOG_FILE) 2>&1

setup-docker:
	@echo "Setting up Docker..." | tee -a $(LOG_FILE)
	docker --version >> $(LOG_FILE) 2>&1 || (echo "Docker not installed" && exit 1)

# Testing
test: test-contracts test-backend test-frontend test-ai
	@echo "All tests passed." | tee -a $(LOG_FILE)

test-contracts:
	@echo "Testing contracts..." | tee -a $(LOG_FILE)
	cd contracts && npx hardhat test >> $(LOG_FILE) 2>&1

test-backend:
	@echo "Testing backend..." | tee -a $(LOG_FILE)
	cd backend && npm test >> $(LOG_FILE) 2>&1

test-frontend:
	@echo "Testing frontend..." | tee -a $(LOG_FILE)
	cd frontend && npm test -- --watchAll=false >> $(LOG_FILE) 2>&1

test-ai:
	@echo "Testing AI models..." | tee -a $(LOG_FILE)
	cd ai-models && python -m pytest scripts/ >> $(LOG_FILE) 2>&1

# Deployment
deploy: deploy-staging
	@echo "Deployment complete." | tee -a $(LOG_FILE)

deploy-staging:
	@echo "Deploying to staging..." | tee -a $(LOG_FILE)
	./scripts/deploy.sh --env staging >> $(LOG_FILE) 2>&1

deploy-production:
	@echo "Deploying to production..." | tee -a $(LOG_FILE)
	./scripts/deploy.sh --env production >> $(LOG_FILE) 2>&1

# Entropy validation
entropy-check:
	@echo "Checking entropy homeostasis..." | tee -a $(LOG_FILE)
	# Simulate entropy calculation (replace with real script)
	python -c "import random; entropy = random.uniform(900, 1100); print(f'Global Entropy: {entropy} ERU'); exit(0 if 950 <= entropy <= 1050 else 1)" >> $(LOG_FILE) 2>&1
	@echo "Entropy within equilibrium range." | tee -a $(LOG_FILE)

# Component-specific builds
contracts:
	@echo "Building contracts..." | tee -a $(LOG_FILE)
	cd contracts && npx hardhat compile >> $(LOG_FILE) 2>&1

backend:
	@echo "Building backend..." | tee -a $(LOG_FILE)
	cd backend && npm run build >> $(LOG_FILE) 2>&1

frontend:
	@echo "Building frontend..." | tee -a $(LOG_FILE)
	cd frontend && npm run build >> $(LOG_FILE) 2>&1

ai:
	@echo "Training AI models..." | tee -a $(LOG_FILE)
	cd ai-models && python scripts/train_model.py >> $(LOG_FILE) 2>&1

sensors:
	@echo "Running sensor simulations..." | tee -a $(LOG_FILE)
	cd sensors/simulators && python sensor_sim.py >> $(LOG_FILE) 2>&1 &
	@echo "Sensor sim running in background."

assemblers:
	@echo "Testing assemblers..." | tee -a $(LOG_FILE)
	cd assemblers/control && python assembler.py >> $(LOG_FILE) 2>&1

# Full pipeline
all: setup test entropy-check deploy
	@echo "Full pipeline completed successfully." | tee -a $(LOG_FILE)

# Cleanup
clean:
	@echo "Cleaning artifacts..." | tee -a $(LOG_FILE)
	rm -rf contracts/artifacts contracts/cache backend/dist frontend/build ai-models/models/*.h5 sensors/simulators/__pycache__ $(LOG_FILE)
	docker system prune -f >> $(LOG_FILE) 2>&1

# Environment checks
check-env:
	@echo "Checking environment..." | tee -a $(LOG_FILE)
	node --version | grep $(NODE_VERSION) >> $(LOG_FILE) 2>&1 || echo "Node version mismatch"
	python --version | grep $(PYTHON_VERSION) >> $(LOG_FILE) 2>&1 || echo "Python version mismatch"
	test -f $(ENV_FILE) || echo "Warning: $(ENV_FILE) not found"

# Docker shortcuts
docker-up:
	docker-compose -f $(DOCKER_COMPOSE_FILE) up --build -d

docker-down:
	docker-compose -f $(DOCKER_COMPOSE_FILE) down

docker-logs:
	docker-compose -f $(DOCKER_COMPOSE_FILE) logs -f
