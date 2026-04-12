import numpy as np
from scipy.fft import fft
from scipy.signal import welch
from scipy.stats import entropy
from sklearn.ensemble import RandomForestClassifier
from sklearn.model_selection import train_test_split
from sklearn.metrics import accuracy_score
import joblib
import os


class RFAnalyzer:
    def __init__(self, sample_rate, samples_per_window):
        self.sample_rate = sample_rate
        self.samples_per_window = samples_per_window
        self.model = None
        self.feature_names = [
            "peak_frequency",
            "bandwidth",
            "snr",
            "spectral_entropy",
            "spectral_flatness",
            "crest_factor",
            "kurtosis",
        ]
        self.modulation_labels = {"BPSK": 0, "QPSK": 1, "FHSS": 2, "Random": 3}
        self.inverse_modulation_labels = {0: "BPSK", 1: "QPSK", 2: "FHSS", 3: "Random"}
        self.model_path = os.path.join(
            os.path.dirname(__file__), "modulation_classifier.joblib"
        )
        self.anomaly_threshold = 0.7

    def _extract_features(self, iq_data):
        yf = fft(iq_data)
        xf = np.fft.fftfreq(self.samples_per_window, 1 / self.sample_rate)
        positive_freq_indices = np.where(xf >= 0)
        xf_positive = xf[positive_freq_indices]
        yf_positive = np.abs(yf[positive_freq_indices])
        peak_frequency = xf_positive[np.argmax(yf_positive)]

        freqs, psd = welch(iq_data, fs=self.sample_rate, nperseg=self.samples_per_window)
        peak_idx = np.argmax(psd)
        peak_power = psd[peak_idx]
        half_power_threshold = peak_power / 2
        above_threshold_indices = np.where(psd >= half_power_threshold)[0]
        if len(above_threshold_indices) > 0:
            bandwidth = (
                freqs[above_threshold_indices[-1]] - freqs[above_threshold_indices[0]]
            )
        else:
            bandwidth = 0.0

        signal_power = peak_power
        noise_power_indices = np.where(psd < half_power_threshold)
        if len(noise_power_indices[0]) > 0:
            noise_power = np.mean(psd[noise_power_indices])
            snr = (
                10 * np.log10(signal_power / noise_power) if noise_power > 0 else 0
            )
        else:
            snr = 0

        normalized_psd = psd / np.sum(psd)
        spectral_entropy_val = entropy(normalized_psd + 1e-10)
        geometric_mean = np.exp(np.mean(np.log(psd + 1e-10)))
        arithmetic_mean = np.mean(psd)
        spectral_flatness = geometric_mean / (arithmetic_mean + 1e-10)
        peak_amplitude = np.max(np.abs(iq_data))
        rms_amplitude = np.sqrt(np.mean(iq_data**2))
        crest_factor = peak_amplitude / (rms_amplitude + 1e-10)
        kurtosis = np.mean((iq_data - np.mean(iq_data)) ** 4) / (
            np.std(iq_data) ** 4 + 1e-10
        )

        return [
            peak_frequency,
            bandwidth,
            snr,
            spectral_entropy_val,
            spectral_flatness,
            crest_factor,
            kurtosis,
        ]

    def _detect_anomalies(self, features, modulation_class):
        peak_freq, bandwidth, snr, spec_entropy, spec_flatness, crest_factor, kurt = (
            features
        )
        anomaly_score = 0
        if spec_entropy > 5.0:
            anomaly_score += 0.3
        if crest_factor > 4.5 or crest_factor < 2.0:
            anomaly_score += 0.2
        if kurt > 5.0 or kurt < 2.0:
            anomaly_score += 0.2
        if modulation_class == "BPSK" and spec_entropy > 4.5:
            anomaly_score += 0.3
        return anomaly_score

    def train_classifier(self, num_samples=1000):
        print("Training modulation classifier...")
        X = []
        y = []
        for _ in range(num_samples // 4):
            freq = 433e6
            amplitude = 1.0
            phase = np.random.choice([0, np.pi])
            noise_level = np.random.uniform(0.05, 0.15)
            t = np.linspace(
                0,
                self.samples_per_window / self.sample_rate,
                self.samples_per_window,
                endpoint=False,
            )
            iq_data = amplitude * np.sin(
                2 * np.pi * freq * t + phase
            ) + np.random.normal(0, noise_level, self.samples_per_window)
            X.append(self._extract_features(iq_data))
            y.append(self.modulation_labels["BPSK"])
        for _ in range(num_samples // 4):
            freq = np.random.uniform(800e6, 850e6)
            amplitude = 0.8
            noise_level = np.random.uniform(0.2, 0.4)
            t = np.linspace(
                0,
                self.samples_per_window / self.sample_rate,
                self.samples_per_window,
                endpoint=False,
            )
            phase = np.random.choice([0, np.pi / 2, np.pi, 3 * np.pi / 2])
            iq_data = amplitude * np.sin(
                2 * np.pi * freq * t + phase
            ) + np.random.normal(0, noise_level, self.samples_per_window)
            X.append(self._extract_features(iq_data))
            y.append(self.modulation_labels["QPSK"])
        for _ in range(num_samples // 4):
            freq = np.random.uniform(900e6, 930e6)
            amplitude = 1.2
            noise_level = np.random.uniform(0.4, 0.6)
            t = np.linspace(
                0,
                self.samples_per_window / self.sample_rate,
                self.samples_per_window,
                endpoint=False,
            )
            iq_data = amplitude * np.sin(
                2 * np.pi * freq * t
            ) + np.random.normal(0, noise_level, self.samples_per_window)
            X.append(self._extract_features(iq_data))
            y.append(self.modulation_labels["FHSS"])
        for _ in range(num_samples // 4):
            noise_level = np.random.uniform(0.5, 1.0)
            iq_data = np.random.normal(0, noise_level, self.samples_per_window)
            X.append(self._extract_features(iq_data))
            y.append(self.modulation_labels["Random"])

        X = np.array(X)
        y = np.array(y)
        X_train, X_test, y_train, y_test = train_test_split(
            X, y, test_size=0.2, random_state=42
        )
        self.model = RandomForestClassifier(n_estimators=100, random_state=42)
        self.model.fit(X_train, y_train)
        y_pred = self.model.predict(X_test)
        accuracy = accuracy_score(y_test, y_pred)
        print(f"Classifier accuracy: {accuracy:.3f}")
        joblib.dump(self.model, self.model_path)
        print(f"Modulation classifier trained and saved to {self.model_path}")

    def load_classifier(self):
        if os.path.exists(self.model_path):
            self.model = joblib.load(self.model_path)
            print(f"Modulation classifier loaded from {self.model_path}")
        else:
            print("No pre-trained model found. Training a new one.")
            self.train_classifier()

    def analyze_iq_data(self, iq_data):
        if self.model is None:
            self.load_classifier()

        features = self._extract_features(np.array(iq_data))
        if self.model:
            modulation_idx = self.model.predict([features])[0]
            modulation_class = self.inverse_modulation_labels.get(
                modulation_idx, "Unknown"
            )
            probabilities = self.model.predict_proba([features])[0]
            confidence = float(np.max(probabilities)) * 100
        else:
            modulation_class = "Unknown"
            confidence = 0.0

        anomaly_score = self._detect_anomalies(features, modulation_class)
        yf = fft(iq_data)
        xf = np.fft.fftfreq(self.samples_per_window, 1 / self.sample_rate)
        positive_freq_indices = np.where(xf >= 0)
        xf_positive = xf[positive_freq_indices].tolist()
        yf_positive_abs = (np.abs(yf[positive_freq_indices]) ** 2).tolist()

        # Generate IQ constellation data (subsample to 64 points for performance)
        iq_arr = np.array(iq_data)
        stride = max(1, len(iq_arr) // 64)
        iq_i = iq_arr[::stride][:64].tolist()
        iq_q = np.roll(iq_arr, 1)[::stride][:64].tolist()

        return {
            "peak_frequency": features[0],
            "bandwidth": features[1],
            "snr": features[2],
            "spectral_entropy": features[3],
            "spectral_flatness": features[4],
            "crest_factor": features[5],
            "kurtosis": features[6],
            "modulation_class": modulation_class,
            "confidence": confidence,
            "anomaly_score": anomaly_score,
            "spectrum_xf": xf_positive,
            "spectrum_yf": yf_positive_abs,
            "iq_constellation": {"i": iq_i, "q": iq_q},
        }
