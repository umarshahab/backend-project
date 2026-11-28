
import json

from django.conf import settings
from django.contrib.auth import (
    authenticate,
    get_user_model,
    login,
    logout,
)
from django.contrib.auth.forms import PasswordResetForm
from django.http import JsonResponse
from django.views.decorators.csrf import (
    csrf_protect,
    ensure_csrf_cookie,
)
from django.views.decorators.http import require_GET, require_POST


User = get_user_model()


def get_json_body(request):
    try:
        return json.loads(request.body or "{}")
    except (json.JSONDecodeError, UnicodeDecodeError):
        return None


def user_payload(user):
    name = user.get_full_name().strip()

    if not name:
        name = user.first_name or user.username

    role = "admin" if user.is_staff or user.is_superuser else "user"

    return {
        "id": user.id,
        "email": user.email,
        "name": name,
        "role": role,
        "instansi": getattr(user, "instansi", None)
        or "Diskominfo Kota Dumai",
        "avatar": (
            "https://api.dicebear.com/7.x/avataaars/svg"
            f"?seed={user.username}"
        ),
    }


@ensure_csrf_cookie
@require_GET
def csrf_token(request):
    return JsonResponse({
        "detail": "CSRF cookie berhasil disiapkan."
    })


@csrf_protect
@require_POST
def login_view(request):
    data = get_json_body(request)

    if data is None:
        return JsonResponse({
            "detail": "Format JSON tidak valid."
        }, status=400)

    email = data.get("email", "").strip().lower()
    password = data.get("password", "")

    if not email or not password:
        return JsonResponse({
            "detail": "Email dan password wajib diisi."
        }, status=400)

    user = User.objects.filter(email__iexact=email).first()

    if user is None:
        return JsonResponse({
            "detail": "Email atau password salah."
        }, status=401)

    authenticated_user = authenticate(
        request,
        username=user.get_username(),
        password=password,
    )

    if authenticated_user is None:
        return JsonResponse({
            "detail": "Email atau password salah."
        }, status=401)

    if not authenticated_user.is_active:
        return JsonResponse({
            "detail": "Akun tidak aktif. Hubungi administrator."
        }, status=403)

    login(request, authenticated_user)

    return JsonResponse({
        "user": user_payload(authenticated_user),
        "detail": "Login berhasil",
    })


@csrf_protect
@require_POST
def logout_view(request):
    logout(request)

    return JsonResponse({
        "detail": "Logout berhasil"
    })


@ensure_csrf_cookie
@require_GET
def current_user(request):
    if not request.user.is_authenticated:
        return JsonResponse({
            "detail": "Anda belum login."
        }, status=401)

    return JsonResponse(user_payload(request.user))


@csrf_protect
@require_POST
def forgot_password(request):
    data = get_json_body(request)

    if data is None:
        return JsonResponse({
            "detail": "Format JSON tidak valid."
        }, status=400)

    email = data.get("email", "").strip()

    if not email:
        return JsonResponse({
            "detail": "Email wajib diisi."
        }, status=400)

    form = PasswordResetForm({"email": email})

    if not form.is_valid():
        return JsonResponse({
            "detail": (
                "Jika email terdaftar dan aktif, "
                "instruksi pemulihan akan dikirim."
            )
        })

    form.save(
        request=request,
        use_https=request.is_secure(),
        from_email=settings.DEFAULT_FROM_EMAIL,
    )

    return JsonResponse({
        "detail": "Tautan pemulihan kata sandi telah dikirim ke email Anda."
    })
