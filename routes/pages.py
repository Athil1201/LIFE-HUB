from flask import Blueprint, render_template, send_from_directory, Response
import os

pages_bp = Blueprint('pages', __name__)


@pages_bp.route('/')
def index():
    return render_template('index.html')


@pages_bp.route('/static/<path:filename>')
def serve_static(filename):
    return send_from_directory('static', filename)


@pages_bp.route('/favicon.ico')
def favicon():
    return Response(status=204)
