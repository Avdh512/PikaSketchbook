"""WSGI entry point for Gunicorn and other production servers."""

from app import app

if __name__ == '__main__':
    app.run()
