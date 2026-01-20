import pandas as pd
import numpy as np
import tensorflow as tf
from tensorflow import keras
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import StandardScaler
from sklearn.metrics import mean_squared_error
import matplotlib.pyplot as plt
import os
import logging

# Logging setup
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Enable GPU if available
physical_devices = tf.config.list_physical_devices('GPU')
if physical_devices:
    tf.config.experimental.set_memory_growth(physical_devices[0], True)
    logger.info("GPU enabled")
else:
    logger.info("GPU not available, using CPU")

# Load and preprocess data
def load_data(filepath='data/sensor_data.csv'):
    df = pd.read_csv(filepath)
    # Assume columns: timestamp, entropyLevel, resourceAvailability, temperature, humidity
    df['timestamp'] = pd.to_datetime(df['timestamp'])
    df = df.sort_values('timestamp')
    
    # Feature engineering: Add rolling averages for time-series
    df['entropy_rolling'] = df['entropyLevel'].rolling(window=10).mean()
    df['resource_rolling'] = df['resourceAvailability'].rolling(window=10).mean()
    df = df.dropna()  # Drop NaNs from rolling
    
    features = ['entropyLevel', 'resourceAvailability', 'temperature', 'humidity', 'entropy_rolling', 'resource_rolling']
    target = 'entropyLevel'  # Predict next entropy level
    
    X = df[features].values
    y = df[target].shift(-1).dropna().values  # Predict next step
    X = X[:-1]  # Align lengths
    
    # Scale features
    scaler = StandardScaler()
    X_scaled = scaler.fit_transform(X)
    
    return X_scaled, y, scaler

# Build LSTM model for time-series prediction
def build_model(input_shape):
    model = keras.Sequential([
        keras.layers.LSTM(128, return_sequences=True, input_shape=input_shape),
        keras.layers.Dropout(0.2),
        keras.layers.LSTM(64),
        keras.layers.Dropout(0.2),
        keras.layers.Dense(32, activation='relu'),
        keras.layers.Dense(1)  # Output: predicted entropy
    ])
    model.compile(optimizer=keras.optimizers.Adam(learning_rate=0.001), loss='mse', metrics=['mae'])
    return model

# Train and evaluate
def train_model(X, y):
    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)
    
    # Reshape for LSTM (samples, timesteps, features)
    X_train = X_train.reshape((X_train.shape[0], 1, X_train.shape[1]))
    X_test = X_test.reshape((X_test.shape[0], 1, X_test.shape[1]))
    
    model = build_model((X_train.shape[1], X_train.shape[2]))
    
    # Callbacks
    early_stop = keras.callbacks.EarlyStopping(monitor='val_loss', patience=10, restore_best_weights=True)
    tensorboard = keras.callbacks.TensorBoard(log_dir='./logs', histogram_freq=1)
    
    # Train
    history = model.fit(
        X_train, y_train,
        epochs=100,
        batch_size=32,
        validation_split=0.2,
        callbacks=[early_stop, tensorboard],
        verbose=1
    )
    
    # Evaluate
    y_pred = model.predict(X_test)
    mse = mean_squared_error(y_test, y_pred)
    logger.info(f"Test MSE: {mse}")
    
    # Plot training history
    plt.plot(history.history['loss'], label='Train Loss')
    plt.plot(history.history['val_loss'], label='Val Loss')
    plt.legend()
    plt.savefig('models/training_history.png')
    plt.show()
    
    return model

# Main execution
if __name__ == '__main__':
    logger.info("Starting AI model training for Planetary Homeostasis DAO")
    
    # Load data
    X, y, scaler = load_data()
    logger.info(f"Data loaded: {X.shape[0]} samples, {X.shape[1]} features")
    
    # Train model
    model = train_model(X, y)
    
    # Save model and scaler
    os.makedirs('models', exist_ok=True)
    model.save('models/entropy_predictor.h5')
    np.save('models/scaler.npy', scaler.mean_), np.save('models/scaler_scale.npy', scaler.scale_)
    logger.info("Model and scaler saved")
    
    # Example prediction
    sample_input = X[0].reshape(1, 1, -1)
    prediction = model.predict(sample_input)
    logger.info(f"Sample prediction: {prediction[0][0]}")
