# -*- coding: utf-8 -*-
"""Tiny local web server for the STOMPGAME! offline mirror."""
import http.server
import os
import socket
import socketserver
import sys
import threading
import webbrowser

HERE = os.path.dirname(os.path.abspath(__file__))
os.chdir(HERE)


def pick_port(start=8931, end=8960):
    for p in range(start, end):
        s = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
        try:
            s.bind(('127.0.0.1', p))
            return p
        except OSError:
            continue
        finally:
            s.close()
    return None


class Handler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, fmt, *args):
        pass


class Server(socketserver.ThreadingTCPServer):
    allow_reuse_address = True
    daemon_threads = True


def main():
    port = pick_port()
    if port is None:
        print('No free port found in 8931-8960.')
        input('Press Enter to exit...')
        return 1

    url = 'http://127.0.0.1:%d/index.html' % port
    httpd = Server(('127.0.0.1', port), Handler)

    print('=' * 52)
    print(' STOMPGAME!  offline server is running')
    print(' ' + url)
    print(' Close this window to stop it.')
    print('=' * 52)

    if os.environ.get('STOMP_NO_BROWSER') != '1':
        threading.Timer(0.8, lambda: webbrowser.open(url)).start()

    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        httpd.server_close()
    return 0


if __name__ == '__main__':
    sys.exit(main())
