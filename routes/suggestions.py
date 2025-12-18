from flask import Blueprint, jsonify, session
from models import db, Transaction, Reminder, ActivityLog
from datetime import datetime, timedelta
from collections import defaultdict

suggestions_bp = Blueprint('suggestions', __name__)


def analyze_spending_patterns(transactions):
    patterns = []
    
    if not transactions:
        return patterns
    
    category_totals = defaultdict(float)
    category_counts = defaultdict(int)
    
    for t in transactions:
        category_totals[t.category] += t.amount
        category_counts[t.category] += 1
    
    if category_totals:
        top_category = max(category_totals, key=category_totals.get)
        patterns.append({
            'type': 'spending_insight',
            'icon': '💰',
            'title': 'Top Spending Category',
            'message': f"You spend most on {top_category.replace('_', ' ').title()} (${category_totals[top_category]:.2f} total)",
            'priority': 'info'
        })
    
    grocery_txns = [t for t in transactions if t.category == 'grocery']
    if len(grocery_txns) >= 2:
        days_with_grocery = set()
        for t in grocery_txns:
            days_with_grocery.add(t.created_at.strftime('%A'))
        
        if len(days_with_grocery) <= 2:
            common_day = max(set(t.created_at.strftime('%A') for t in grocery_txns), 
                           key=lambda d: sum(1 for t in grocery_txns if t.created_at.strftime('%A') == d))
            patterns.append({
                'type': 'habit_insight',
                'icon': '🛒',
                'title': 'Grocery Shopping Pattern',
                'message': f"You usually shop for groceries on {common_day}s",
                'priority': 'info'
            })
    
    return patterns


def analyze_upcoming_reminders(reminders):
    suggestions = []
    now = datetime.utcnow()
    
    for r in reminders:
        if r.is_completed:
            continue
            
        days_until = (r.due_date - now).days
        
        if days_until < 0:
            suggestions.append({
                'type': 'overdue_reminder',
                'icon': '⚠️',
                'title': 'Overdue Reminder',
                'message': f"'{r.title}' was due {abs(days_until)} days ago",
                'priority': 'high',
                'action': {'type': 'view_reminder', 'id': r.id}
            })
        elif days_until == 0:
            suggestions.append({
                'type': 'due_today',
                'icon': '📅',
                'title': 'Due Today',
                'message': f"'{r.title}' is due today",
                'priority': 'high',
                'action': {'type': 'view_reminder', 'id': r.id}
            })
        elif days_until <= 3:
            suggestions.append({
                'type': 'upcoming',
                'icon': '🔔',
                'title': 'Coming Up Soon',
                'message': f"'{r.title}' is due in {days_until} days",
                'priority': 'medium',
                'action': {'type': 'view_reminder', 'id': r.id}
            })
    
    return suggestions


def generate_bill_suggestions(transactions):
    suggestions = []
    now = datetime.utcnow()
    
    bill_categories = ['electricity', 'water', 'gas', 'internet', 'mobile']
    
    for category in bill_categories:
        category_txns = [t for t in transactions if t.category == category]
        
        if not category_txns:
            suggestions.append({
                'type': 'bill_reminder',
                'icon': '💡' if category == 'electricity' else '💧' if category == 'water' else '🔥' if category == 'gas' else '📶' if category == 'internet' else '📱',
                'title': f'{category.title()} Bill',
                'message': f"No recent {category} payments found. Don't forget to pay your bills!",
                'priority': 'medium',
                'action': {'type': 'pay_bill', 'category': category}
            })
        else:
            last_payment = max(category_txns, key=lambda t: t.created_at)
            days_since = (now - last_payment.created_at).days
            
            if days_since > 25:
                suggestions.append({
                    'type': 'bill_due',
                    'icon': '💡' if category == 'electricity' else '💧' if category == 'water' else '🔥' if category == 'gas' else '📶' if category == 'internet' else '📱',
                    'title': f'{category.title()} Bill Due',
                    'message': f"It's been {days_since} days since your last {category} payment",
                    'priority': 'high',
                    'action': {'type': 'pay_bill', 'category': category}
                })
    
    return suggestions


def generate_activity_suggestions(activities):
    suggestions = []
    
    if not activities:
        suggestions.append({
            'type': 'welcome',
            'icon': '👋',
            'title': 'Welcome to LifeHub!',
            'message': 'Start by adding reminders or making your first payment',
            'priority': 'info'
        })
        return suggestions
    
    recent_activities = [a for a in activities if (datetime.utcnow() - a.created_at).days <= 7]
    
    if len(recent_activities) < 3:
        suggestions.append({
            'type': 'engagement',
            'icon': '📊',
            'title': 'Stay Organized',
            'message': 'Add more reminders to keep track of your tasks and bills',
            'priority': 'low'
        })
    
    return suggestions


@suggestions_bp.route('', methods=['GET'])
def get_suggestions():
    user_id = session.get('user_id')
    if not user_id:
        return jsonify({'error': 'Authentication required'}), 401
    
    thirty_days_ago = datetime.utcnow() - timedelta(days=30)
    
    transactions = Transaction.query.filter(
        Transaction.user_id == user_id,
        Transaction.created_at >= thirty_days_ago
    ).all()
    
    reminders = Reminder.query.filter_by(user_id=user_id).all()
    
    activities = ActivityLog.query.filter(
        ActivityLog.user_id == user_id,
        ActivityLog.created_at >= thirty_days_ago
    ).all()
    
    all_suggestions = []
    
    all_suggestions.extend(analyze_upcoming_reminders(reminders))
    all_suggestions.extend(generate_bill_suggestions(transactions))
    all_suggestions.extend(analyze_spending_patterns(transactions))
    all_suggestions.extend(generate_activity_suggestions(activities))
    
    priority_order = {'high': 0, 'medium': 1, 'info': 2, 'low': 3}
    all_suggestions.sort(key=lambda x: priority_order.get(x.get('priority', 'low'), 3))
    
    return jsonify({
        'suggestions': all_suggestions[:10]
    }), 200
