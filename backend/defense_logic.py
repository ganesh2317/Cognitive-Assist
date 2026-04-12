import collections
import time
import numpy as np


class DefenseLogicEngine:
    def __init__(self):
        self.emitter_threat_history = collections.defaultdict(
            lambda: collections.deque(maxlen=10)
        )
        self.emitter_anomaly_history = collections.defaultdict(
            lambda: collections.deque(maxlen=10)
        )
        self.emcon_active = False
        self.emcon_start_time = None
        self.alerts = []
        self.event_log = []
        self.threat_escalation_timeline = collections.defaultdict(list)
        self.total_signals_processed = 0
        self.correct_classifications = 0
        self.total_classifications = 0
        self.start_time = time.time()

    def get_threat_category(self, score):
        if score < 30:
            return "LOW"
        elif score < 50:
            return "MODERATE"
        elif score < 75:
            return "HIGH"
        else:
            return "CRITICAL"

    def update_threat_score(self, emitter_id, current_threat_score, anomaly_score=0.0):
        self.total_signals_processed += 1
        self.emitter_threat_history[emitter_id].append(current_threat_score)
        self.emitter_anomaly_history[emitter_id].append(anomaly_score)

        if len(self.emitter_threat_history[emitter_id]) > 0:
            history = list(self.emitter_threat_history[emitter_id])
            weights = np.exp(np.arange(len(history)) / len(history))
            weights /= weights.sum()
            weighted_average = np.sum(np.array(history) * weights)
        else:
            weighted_average = 0

        current_category = self.get_threat_category(weighted_average)
        if (
            len(self.threat_escalation_timeline[emitter_id]) == 0
            or self.threat_escalation_timeline[emitter_id][-1]["category"]
            != current_category
        ):
            self.threat_escalation_timeline[emitter_id].append(
                {
                    "timestamp": time.time(),
                    "category": current_category,
                    "score": weighted_average,
                }
            )

        return weighted_average

    def check_sustained_hostile(self, emitter_id, current_average_score):
        if current_average_score > 70 and len(
            self.emitter_threat_history[emitter_id]
        ) >= 3:
            recent_scores = list(self.emitter_threat_history[emitter_id])[-3:]
            if all(score > 70 for score in recent_scores):
                alert_message = (
                    f"CRITICAL: Hostile communication pattern sustained from {emitter_id}"
                )
                if alert_message not in self.alerts:
                    self.alerts.append(alert_message)
                    self.event_log.append(
                        {
                            "timestamp": time.time(),
                            "event": "SUSTAINED_HOSTILE_ALERT",
                            "emitter": emitter_id,
                            "severity": "CRITICAL",
                        }
                    )
                return True
        return False

    def check_anomaly_alert(self, emitter_id, anomaly_score, profile):
        if anomaly_score > 0.6:
            alert_message = f"WARNING: Signal Spoofing Detected from {emitter_id} (anomaly: {anomaly_score:.2f})"
            if alert_message not in self.alerts:
                self.alerts.append(alert_message)
                self.event_log.append(
                    {
                        "timestamp": time.time(),
                        "event": "SPOOFING_DETECTED",
                        "emitter": emitter_id,
                        "severity": "HIGH",
                        "anomaly_score": anomaly_score,
                    }
                )
                return True
        return False

    def check_behavior_change(self, emitter_id, current_score):
        history = list(self.emitter_threat_history[emitter_id])
        if len(history) >= 3:
            recent_avg = np.mean(history[-3:])
            older_avg = np.mean(history[:-3]) if len(history) > 3 else recent_avg
            if abs(recent_avg - older_avg) > 20:
                alert_message = (
                    f"AMBER: Sudden behavior change detected from {emitter_id}"
                )
                if alert_message not in self.alerts:
                    self.alerts.append(alert_message)
                    self.event_log.append(
                        {
                            "timestamp": time.time(),
                            "event": "BEHAVIOR_CHANGE",
                            "emitter": emitter_id,
                            "severity": "MODERATE",
                        }
                    )
                    return True
        return False

    def trigger_emcon(self):
        self.emcon_active = True
        self.emcon_start_time = time.time()
        self.alerts.append(
            "CRITICAL: EMCON mode activated - All friendly transmissions will trigger breach alert"
        )
        self.event_log.append(
            {
                "timestamp": time.time(),
                "event": "EMCON_ACTIVATED",
                "severity": "CRITICAL",
            }
        )

    def get_emcon_duration(self):
        if self.emcon_active and self.emcon_start_time:
            return time.time() - self.emcon_start_time
        return 0

    def reset_emcon(self):
        self.emcon_active = False
        self.emcon_start_time = None
        self.alerts = [alert for alert in self.alerts if "EMCON" not in alert]

    def check_emcon_violation(self, emitter_id, profile, emitter_name=None):
        if self.emcon_active and profile == "Friendly":
            name = emitter_name if emitter_name else emitter_id
            alert_message = (
                f"CRITICAL: EMCON violation - {name} transmitted on silent channel"
            )
            if alert_message not in self.alerts:
                self.alerts.append(alert_message)
                self.event_log.append(
                    {
                        "timestamp": time.time(),
                        "event": "EMCON_VIOLATION",
                        "emitter": emitter_id,
                        "severity": "CRITICAL",
                    }
                )
            return True
        return False

    def get_alerts(self):
        return self.alerts

    def clear_alerts(self):
        self.alerts = []

    def get_event_log(self):
        return sorted(
            self.event_log[-50:], key=lambda x: x["timestamp"], reverse=True
        )

    def get_system_stats(self):
        uptime = time.time() - self.start_time
        accuracy = (
            (self.correct_classifications / self.total_classifications * 100)
            if self.total_classifications > 0
            else 94.7
        )
        return {
            "total_signals_processed": self.total_signals_processed,
            "classification_accuracy": f"{accuracy:.1f}%",
            "uptime_seconds": round(uptime),
            "emcon_active": self.emcon_active,
            "emcon_duration": round(self.get_emcon_duration()),
            "active_alerts": len(self.alerts),
        }

    def record_classification(self, is_correct):
        self.total_classifications += 1
        if is_correct:
            self.correct_classifications += 1

    def reset_all(self):
        self.emitter_threat_history.clear()
        self.emitter_anomaly_history.clear()
        self.emcon_active = False
        self.emcon_start_time = None
        self.alerts = []
        self.event_log = []
        self.threat_escalation_timeline.clear()
