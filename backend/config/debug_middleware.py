class RecommendationDebugMiddleware:
    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        if request.path.startswith("/api/recommendations/"):
            print("\n========== RECOMMENDATION DEBUG ==========")
            print("Path:", request.path)
            print("Method:", request.method)
            print("Origin:", request.headers.get("Origin"))
            print("Host:", request.get_host())
            print("Session Key:", request.session.session_key)
            print("Session Cookie:", bool(request.COOKIES.get("sessionid")))
            print("CSRF Cookie:", bool(request.COOKIES.get("csrftoken")))
            print("User:", request.user)
            print("Authenticated:", request.user.is_authenticated)
            print("==========================================\n")

        response = self.get_response(request)
        return response