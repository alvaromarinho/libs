import functools
import http.server
import sys

# O http.server padrão aceita fila de 5 conexões; com vários workers do Playwright ele derruba (ERR_CONNECTION_RESET).
class Servidor(http.server.ThreadingHTTPServer):
    request_queue_size = 128

porta, pasta = int(sys.argv[1]), sys.argv[2]
handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=pasta)
Servidor(('127.0.0.1', porta), handler).serve_forever()
