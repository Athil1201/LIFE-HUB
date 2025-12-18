from flask import Blueprint, request, jsonify, session
from models import db, Reminder, ActivityLog
from datetime import datetime

reminders_bp = Blueprint('reminders', __name__)


def login_required():
    user_id = session.get('user_id')
    if not user_id:
        return None, jsonify({'error': 'Authentication required'}), 401
    return user_id, None, None


@reminders_bp.route('', methods=['GET'])
def get_reminders():
    user_id = session.get('user_id')
    if not user_id:
        return jsonify({'error': 'Authentication required'}), 401
    
    category = request.args.get('category')
    completed = request.args.get('completed')
    
    query = Reminder.query.filter_by(user_id=user_id)
    
    if category:
        query = query.filter_by(category=category)
    
    if completed is not None:
        is_completed = completed.lower() == 'true'
        query = query.filter_by(is_completed=is_completed)
    
    reminders = query.order_by(Reminder.due_date.asc()).all()
    
    return jsonify({
        'reminders': [r.to_dict() for r in reminders]
    }), 200


@reminders_bp.route('', methods=['POST'])
def create_reminder():
    user_id = session.get('user_id')
    if not user_id:
        return jsonify({'error': 'Authentication required'}), 401
    
    data = request.get_json()
    
    if not data:
        return jsonify({'error': 'No data provided'}), 400
    
    title = data.get('title', '').strip()
    description = data.get('description', '').strip()
    due_date_str = data.get('due_date')
    category = data.get('category', 'general').strip()
    
    if not title:
        return jsonify({'error': 'Title is required'}), 400
    
    if not due_date_str:
        return jsonify({'error': 'Due date is required'}), 400
    
    try:
        due_date = datetime.fromisoformat(due_date_str.replace('Z', '+00:00'))
    except ValueError:
        return jsonify({'error': 'Invalid date format'}), 400
    
    reminder = Reminder(
        user_id=user_id,
        title=title,
        description=description,
        due_date=due_date,
        category=category
    )
    
    db.session.add(reminder)
    db.session.commit()
    
    activity = ActivityLog(
        user_id=user_id,
        activity_type='reminder_created',
        category=category,
        details=f'Created reminder: {title}'
    )
    db.session.add(activity)
    db.session.commit()
    
    return jsonify({
        'message': 'Reminder created successfully',
        'reminder': reminder.to_dict()
    }), 201


@reminders_bp.route('/<int:reminder_id>', methods=['GET'])
def get_reminder(reminder_id):
    user_id = session.get('user_id')
    if not user_id:
        return jsonify({'error': 'Authentication required'}), 401
    
    reminder = Reminder.query.filter_by(id=reminder_id, user_id=user_id).first()
    
    if not reminder:
        return jsonify({'error': 'Reminder not found'}), 404
    
    return jsonify({'reminder': reminder.to_dict()}), 200


@reminders_bp.route('/<int:reminder_id>', methods=['PUT'])
def update_reminder(reminder_id):
    user_id = session.get('user_id')
    if not user_id:
        return jsonify({'error': 'Authentication required'}), 401
    
    reminder = Reminder.query.filter_by(id=reminder_id, user_id=user_id).first()
    
    if not reminder:
        return jsonify({'error': 'Reminder not found'}), 404
    
    data = request.get_json()
    
    if not data:
        return jsonify({'error': 'No data provided'}), 400
    
    if 'title' in data:
        reminder.title = data['title'].strip()
    
    if 'description' in data:
        reminder.description = data['description'].strip()
    
    if 'due_date' in data:
        try:
            reminder.due_date = datetime.fromisoformat(data['due_date'].replace('Z', '+00:00'))
        except ValueError:
            return jsonify({'error': 'Invalid date format'}), 400
    
    if 'category' in data:
        reminder.category = data['category'].strip()
    
    if 'is_completed' in data:
        reminder.is_completed = bool(data['is_completed'])
    
    db.session.commit()
    
    activity = ActivityLog(
        user_id=user_id,
        activity_type='reminder_updated',
        category=reminder.category,
        details=f'Updated reminder: {reminder.title}'
    )
    db.session.add(activity)
    db.session.commit()
    
    return jsonify({
        'message': 'Reminder updated successfully',
        'reminder': reminder.to_dict()
    }), 200


@reminders_bp.route('/<int:reminder_id>', methods=['DELETE'])
def delete_reminder(reminder_id):
    user_id = session.get('user_id')
    if not user_id:
        return jsonify({'error': 'Authentication required'}), 401
    
    reminder = Reminder.query.filter_by(id=reminder_id, user_id=user_id).first()
    
    if not reminder:
        return jsonify({'error': 'Reminder not found'}), 404
    
    title = reminder.title
    category = reminder.category
    
    db.session.delete(reminder)
    db.session.commit()
    
    activity = ActivityLog(
        user_id=user_id,
        activity_type='reminder_deleted',
        category=category,
        details=f'Deleted reminder: {title}'
    )
    db.session.add(activity)
    db.session.commit()
    
    return jsonify({'message': 'Reminder deleted successfully'}), 200
