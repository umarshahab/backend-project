from rest_framework.throttling import UserRateThrottle


class SafeUserRateThrottle(UserRateThrottle):
    """Rate throttle yang aman terhadap user object kustom maupun mock test."""

    def get_cache_key(self, request, view):
        if request.user and request.user.is_authenticated:
            ident = getattr(request.user, "pk", None) or getattr(request.user, "id", None)
            if ident is None:
                ident = getattr(request.user, "username", None) or self.get_ident(request)
        else:
            ident = self.get_ident(request)

        return self.cache_format % {
            "scope": self.scope,
            "ident": ident,
        }
