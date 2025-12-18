from flask import Blueprint, request, jsonify, session
from models import db, Transaction, ActivityLog
from datetime import datetime
import uuid
import random

payments_bp = Blueprint('payments', __name__)

SERVICE_PROVIDERS = {
    'grocery': ['FreshMart', 'GreenGrocer', 'QuickMart', 'OrganicBasket', 'DailyNeeds'],
    'food': ['FoodExpress', 'QuickBite', 'TastyMeals', 'HomeCook', 'FastFood'],
    'electricity': ['PowerGrid', 'ElectricCo', 'EnergyPlus', 'CityPower'],
    'water': ['WaterWorks', 'AquaSupply', 'CityWater'],
    'gas': ['GasConnect', 'NaturalGas', 'CityGas'],
    'internet': ['NetSpeed', 'FastNet', 'GlobalConnect', 'WebWave'],
    'mobile': ['TeleCom', 'MobileNet', 'QuickCall', 'CellConnect', 'TalkMore']
}


@payments_bp.route('/process', methods=['POST'])
def process_payment():
    user_id = session.get('user_id')
    if not user_id:
        return jsonify({'error': 'Authentication required'}), 401
    
    data = request.get_json()
    
    if not data:
        return jsonify({'error': 'No data provided'}), 400
    
    category = data.get('category', '').strip()
    service_name = data.get('service_name', '').strip()
    amount = data.get('amount')
    description = data.get('description', '').strip()
    
    if not category:
        return jsonify({'error': 'Category is required'}), 400
    
    if not service_name:
        return jsonify({'error': 'Service name is required'}), 400
    
    if not amount or amount <= 0:
        return jsonify({'error': 'Valid amount is required'}), 400
    
    try:
        amount = float(amount)
    except (ValueError, TypeError):
        return jsonify({'error': 'Invalid amount format'}), 400
    
    transaction_id = f"TXN{datetime.now().strftime('%Y%m%d%H%M%S')}{uuid.uuid4().hex[:8].upper()}"
    
    success_rate = 0.95
    is_successful = random.random() < success_rate
    status = 'completed' if is_successful else 'failed'
    
    transaction = Transaction(
        user_id=user_id,
        transaction_id=transaction_id,
        category=category,
        service_name=service_name,
        amount=amount,
        status=status,
        description=description or f"Payment for {service_name}"
    )
    
    db.session.add(transaction)
    db.session.commit()
    
    activity = ActivityLog(
        user_id=user_id,
        activity_type='payment',
        category=category,
        details=f"Payment of ${amount:.2f} to {service_name} - {status}"
    )
    db.session.add(activity)
    db.session.commit()
    
    return jsonify({
        'message': 'Payment processed' if is_successful else 'Payment failed',
        'transaction': transaction.to_dict(),
        'success': is_successful
    }), 200 if is_successful else 402


@payments_bp.route('/history', methods=['GET'])
def get_transaction_history():
    user_id = session.get('user_id')
    if not user_id:
        return jsonify({'error': 'Authentication required'}), 401
    
    category = request.args.get('category')
    status = request.args.get('status')
    limit = request.args.get('limit', 50, type=int)
    
    query = Transaction.query.filter_by(user_id=user_id)
    
    if category:
        query = query.filter_by(category=category)
    
    if status:
        query = query.filter_by(status=status)
    
    transactions = query.order_by(Transaction.created_at.desc()).limit(limit).all()
    
    return jsonify({
        'transactions': [t.to_dict() for t in transactions]
    }), 200


@payments_bp.route('/providers', methods=['GET'])
def get_service_providers():
    category = request.args.get('category')
    
    if category and category in SERVICE_PROVIDERS:
        return jsonify({'providers': SERVICE_PROVIDERS[category]}), 200
    
    return jsonify({'providers': SERVICE_PROVIDERS}), 200


@payments_bp.route('/stats', methods=['GET'])
def get_payment_stats():
    user_id = session.get('user_id')
    if not user_id:
        return jsonify({'error': 'Authentication required'}), 401
    
    transactions = Transaction.query.filter_by(user_id=user_id, status='completed').all()
    
    stats = {
        'total_spent': sum(t.amount for t in transactions),
        'total_transactions': len(transactions),
        'by_category': {}
    }
    
    for t in transactions:
        if t.category not in stats['by_category']:
            stats['by_category'][t.category] = {'count': 0, 'total': 0}
        stats['by_category'][t.category]['count'] += 1
        stats['by_category'][t.category]['total'] += t.amount
    
    return jsonify({'stats': stats}), 200
