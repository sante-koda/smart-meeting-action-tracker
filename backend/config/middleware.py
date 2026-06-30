class WebAssemblyIsolationMiddleware:
    """
    Appends mandatory Cross-Origin security declarations to allow the frontend
    to instantiate high-performance multi-threaded SharedArrayBuffer processes.
    """
    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        response = self.get_response(request)
        if request.path.startswith('/api/v1/media/') or request.path.startswith('/api/v1/grid/'):
            response["Cross-Origin-Opener-Policy"] = "same-origin"
            response["Cross-Origin-Embedder-Policy"] = "require-corp"
        return response
