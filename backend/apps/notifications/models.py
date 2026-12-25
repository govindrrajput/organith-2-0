from django.db import models


class EmailLog(models.Model):
    recipient = models.EmailField()
    subject = models.CharField(max_length=255)
    template_name = models.CharField(max_length=120)
    event_type = models.CharField(max_length=64, db_index=True)
    idempotency_key = models.CharField(max_length=160, unique=True, null=True, blank=True)
    status = models.CharField(max_length=24, default="QUEUED")
    error_message = models.TextField(blank=True, default="")
    sent_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.event_type} -> {self.recipient} ({self.status})"
