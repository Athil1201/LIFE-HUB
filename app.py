import os
from flask import Flask, session
from flask_session import Session
from models import db

app = Flask(__name__)

app.secret_key = os.environ.get("SESSION_SECRET") or "lifehub-secret-key-change-in-production"
app.config["SQLALCHEMY_DATABASE_URI"] = os.environ.get("DATABASE_URL") or "sqlite:///lifehub.db"
app.config["SQLALCHEMY_ENGINE_OPTIONS"] = {
    "pool_recycle": 300,
    "pool_pre_ping": True,
}
app.config["SQLALCHEMY_TRACK_MODIFICATIONS"] = False

app.config["SESSION_TYPE"] = "sqlalchemy"
app.config["SESSION_SQLALCHEMY"] = db
app.config["SESSION_PERMANENT"] = False
app.config["SESSION_USE_SIGNER"] = True

db.init_app(app)

with app.app_context():
    import models
    db.create_all()
    
Session(app)

from routes.auth import auth_bp
from routes.reminders import reminders_bp
from routes.payments import payments_bp
from routes.suggestions import suggestions_bp
from routes.pages import pages_bp

app.register_blueprint(auth_bp, url_prefix='/api/auth')
app.register_blueprint(reminders_bp, url_prefix='/api/reminders')
app.register_blueprint(payments_bp, url_prefix='/api/payments')
app.register_blueprint(suggestions_bp, url_prefix='/api/suggestions')
app.register_blueprint(pages_bp)

if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5000, debug=True)
