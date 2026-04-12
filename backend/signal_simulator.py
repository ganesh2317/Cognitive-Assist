import numpy as np


class SignalSimulator:
    def __init__(self):
        self.friendly_freq = 433e6
        self.friendly_amplitude = 1.0
        self.friendly_phase = 0
        self.friendly_noise_level = 0.1
        self.friendly_threat_baseline = (5, 15)

        self.unknown_threat_baseline = (30, 50)

        self.hostile_freq_start = 900e6
        self.hostile_freq_end = 930e6
        self.hostile_hop_interval = 3
        self.hostile_noise_level = 0.5
        self.hostile_threat_baseline = (70, 95)
        self.hostile_last_hop_time = 0
        self.hostile_current_freq = self.hostile_freq_start
        self.hostile_burst_active = False
        self.hostile_burst_start = 0

        self.spoofed_threat_baseline = (45, 65)
        self.spoofed_freq_offset = np.random.uniform(-1e6, 1e6)
        self.spoofed_timing_jitter = 0.02

        self.fading_factor = 1.0
        self.fading_direction = -0.02

        self.sample_rate = 10e6
        self.duration = 0.01
        self.samples_per_window = int(self.sample_rate * self.duration)

        self.emitter_names = {
            "Friendly": ["Unit Alpha", "Unit Bravo", "Unit Charlie", "Unit Delta"],
            "Unknown": ["Unidentified-1", "Unknown Operator", "Unidentified-2"],
            "Hostile": ["Threat Zulu", "Threat Yankee", "Threat Xray"],
            "Spoofed": ["Spoof Echo", "Spoof Foxtrot"]
        }
        self.name_counters = {"Friendly": 0, "Unknown": 0, "Hostile": 0, "Spoofed": 0}

    def _apply_fading(self, signal):
        self.fading_factor += self.fading_direction
        if self.fading_factor <= 0.3:
            self.fading_direction = 0.02
        elif self.fading_factor >= 1.0:
            self.fading_direction = -0.02
        fading_variation = np.random.normal(self.fading_factor, 0.05)
        fading_variation = np.clip(fading_variation, 0.3, 1.0)
        return signal * fading_variation

    def _generate_bpsk(self, frequency, amplitude, phase, noise_level):
        t = np.linspace(0, self.duration, self.samples_per_window, endpoint=False)
        carrier = amplitude * np.sin(2 * np.pi * frequency * t + phase)
        noise = np.random.normal(0, noise_level, self.samples_per_window)
        signal = carrier + noise
        return self._apply_fading(signal)

    def _generate_qpsk(self, frequency, amplitude, noise_level):
        t = np.linspace(0, self.duration, self.samples_per_window, endpoint=False)
        phase = np.random.choice([0, np.pi / 2, np.pi, 3 * np.pi / 2])
        carrier = amplitude * np.sin(2 * np.pi * frequency * t + phase)
        noise = np.random.normal(0, noise_level, self.samples_per_window)
        signal = carrier + noise
        return self._apply_fading(signal)

    def _generate_fhss(self, current_time, amplitude, noise_level):
        t = np.linspace(0, self.duration, self.samples_per_window, endpoint=False)
        if current_time - self.hostile_last_hop_time >= self.hostile_hop_interval:
            self.hostile_current_freq = np.random.uniform(
                self.hostile_freq_start, self.hostile_freq_end
            )
            self.hostile_last_hop_time = current_time
            if np.random.random() > 0.7:
                self.hostile_burst_active = True
                self.hostile_burst_start = current_time
        if self.hostile_burst_active and current_time - self.hostile_burst_start < 0.5:
            amplitude *= 1.5
            noise_level *= 2.0
        else:
            self.hostile_burst_active = False
        carrier = amplitude * np.sin(2 * np.pi * self.hostile_current_freq * t)
        noise = np.random.normal(0, noise_level, self.samples_per_window)
        signal = carrier + noise
        return self._apply_fading(signal), self.hostile_current_freq

    def _generate_spoofed(self, amplitude, noise_level):
        t = np.linspace(0, self.duration, self.samples_per_window, endpoint=False)
        spoofed_freq = self.friendly_freq + self.spoofed_freq_offset
        timing_jitter = np.random.normal(
            0, self.spoofed_timing_jitter, self.samples_per_window
        )
        t_jittered = t + timing_jitter
        carrier = amplitude * np.sin(2 * np.pi * spoofed_freq * t_jittered)
        noise = np.random.normal(0, noise_level, self.samples_per_window)
        signal = carrier + noise
        return self._apply_fading(signal)

    def get_emitter_name(self, profile):
        names = self.emitter_names.get(profile, ["Unknown"])
        idx = self.name_counters.get(profile, 0) % len(names)
        self.name_counters[profile] = idx + 1
        return names[idx]

    def generate_friendly_signal(self):
        iq_data = self._generate_bpsk(
            self.friendly_freq,
            self.friendly_amplitude,
            self.friendly_phase,
            self.friendly_noise_level,
        )
        threat_score = np.random.randint(
            self.friendly_threat_baseline[0], self.friendly_threat_baseline[1] + 1
        )
        emitter_name = self.get_emitter_name("Friendly")
        return {
            "iq_data": iq_data.tolist(),
            "modulation": "BPSK",
            "threat_score": threat_score,
            "profile": "Friendly",
            "emitter_name": emitter_name,
        }

    def generate_unknown_signal(self):
        random_freq = np.random.uniform(800e6, 850e6)
        iq_data = self._generate_qpsk(random_freq, 0.8, 0.3)
        threat_score = np.random.randint(
            self.unknown_threat_baseline[0], self.unknown_threat_baseline[1] + 1
        )
        emitter_name = self.get_emitter_name("Unknown")
        return {
            "iq_data": iq_data.tolist(),
            "modulation": np.random.choice(["QPSK", "Random"]),
            "threat_score": threat_score,
            "profile": "Unknown",
            "emitter_name": emitter_name,
        }

    def generate_hostile_signal(self, current_time):
        iq_data, actual_freq = self._generate_fhss(
            current_time, 1.2, self.hostile_noise_level
        )
        threat_score = np.random.randint(
            self.hostile_threat_baseline[0], self.hostile_threat_baseline[1] + 1
        )
        emitter_name = self.get_emitter_name("Hostile")
        return {
            "iq_data": iq_data.tolist(),
            "modulation": "FHSS",
            "threat_score": threat_score,
            "profile": "Hostile",
            "actual_freq": actual_freq,
            "emitter_name": emitter_name,
        }

    def generate_spoofed_signal(self):
        iq_data = self._generate_spoofed(0.95, 0.15)
        threat_score = np.random.randint(
            self.spoofed_threat_baseline[0], self.spoofed_threat_baseline[1] + 1
        )
        emitter_name = self.get_emitter_name("Spoofed")
        return {
            "iq_data": iq_data.tolist(),
            "modulation": "BPSK",
            "threat_score": threat_score,
            "profile": "Spoofed",
            "emitter_name": emitter_name,
            "anomaly_type": "frequency_offset",
        }

    def get_sample_rate(self):
        return self.sample_rate

    def get_samples_per_window(self):
        return self.samples_per_window
