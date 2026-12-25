import logging
from rest_framework.views import exception_handler

logger = logging.getLogger(__name__)


def custom_exception_handler(exc, context):
    response = exception_handler(exc, context)
    if response is not None:
        detail = response.data
        message = "An error occurred."
        if isinstance(detail, dict):
            if "detail" in detail:
                message = str(detail["detail"])
            else:
                first_key = next(iter(detail), None)
                if first_key:
                    val = detail[first_key]
                    message = f"{first_key}: {val[0] if isinstance(val, list) else val}"
        elif isinstance(detail, list) and detail:
            message = str(detail[0])

        response.data = {
            "error": True,
            "status_code": response.status_code,
            "message": message,
            "details": detail,
        }
    return response
