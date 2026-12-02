import logging
import queue
import sys
import threading

from django.core.cache import cache

from .models import ActivityLog, SystemLog

logger = logging.getLogger(__name__)

_SYSTEM_LOG_QUEUE: queue.Queue = queue.Queue(maxsize=500)
_WORKER_LOCK = threading.Lock()
_WORKER_STARTED = False


def _persist_system_log(payload: dict) -> None:
    try:
        obj = SystemLog.objects.create(**payload)
        if obj.id and obj.id % 30 == 0:
            stale_ids = list(
                SystemLog.objects.order_by("-created_at", "-id")
                .values_list("id", flat=True)[600:800]
            )
            if stale_ids:
                SystemLog.objects.filter(id__in=stale_ids).delete()
    except Exception:
        pass


def _system_log_worker() -> None:
    while True:
        payload = _SYSTEM_LOG_QUEUE.get()
        try:
            _persist_system_log(payload)
        finally:
            _SYSTEM_LOG_QUEUE.task_done()


def _ensure_worker_started() -> None:
    global _WORKER_STARTED
    if _WORKER_STARTED:
        return
    with _WORKER_LOCK:
        if not _WORKER_STARTED:
            thread = threading.Thread(
                target=_system_log_worker,
                name="system-log-writer",
                daemon=True,
            )
            thread.start()
            _WORKER_STARTED = True


def _display_user(user):
    if not user or not getattr(user, "is_authenticated", False):
        return None, "Sistem SI TUAH"
    full_name = (getattr(user, "first_name", "") or "").strip()
    username = getattr(user, "username", "") or "Pengguna"
    return user, (full_name or username)


def record_activity(request_or_user, action, target, module, metadata=None):
    """Mencatat aktivitas pengguna ke tabel dashboard_activity_log secara aman."""
    try:
        user_obj = (
            getattr(request_or_user, "user", request_or_user)
            if request_or_user is not None
            else None
        )
        user_fk, user_name = _display_user(user_obj)
        ActivityLog.objects.create(
            user=user_fk,
            user_name=str(user_name)[:150],
            action=str(action)[:255],
            target=str(target)[:255],
            module=str(module)[:60],
            metadata=metadata or {},
        )
        cache.delete("audit:activity_logs_base")
    except Exception:
        pass


def record_system_log(
    level,
    source,
    message,
    method="",
    path="",
    status_code=None,
    duration_ms=None,
):
    """Mencatat event telemetri/HTTP sistem secara asinkron agar tidak menambah latensi API."""
    payload = {
        "level": level,
        "source": str(source)[:80],
        "message": str(message),
        "method": str(method)[:10],
        "path": str(path)[:255],
        "status_code": status_code,
        "duration_ms": duration_ms,
    }

    # Saat test runner berjalan, tulis langsung agar deterministik; saat runtime HTTP gunakan worker async.
    if "test" in sys.argv:
        _persist_system_log(payload)
        return

    try:
        _ensure_worker_started()
        _SYSTEM_LOG_QUEUE.put_nowait(payload)
    except queue.Full:
        pass
    except Exception:
        pass
