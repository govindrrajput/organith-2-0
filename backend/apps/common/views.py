from django.db import connection
from rest_framework import permissions, views
from rest_framework.response import Response


class HealthCheckView(views.APIView):
    permission_classes = [permissions.AllowAny]
    throttle_classes = []

    def get(self, request):
        db_ok = True
        try:
            with connection.cursor() as cursor:
                cursor.execute("SELECT 1")
        except Exception:
            db_ok = False
        status_code = 200 if db_ok else 503
        return Response(
            {
                "status": "ok" if db_ok else "degraded",
                "database": "connected" if db_ok else "unreachable",
                "service": "organith-backend",
            },
            status=status_code,
        )
