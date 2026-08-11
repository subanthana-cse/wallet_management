const { db } = require('../config/db');

class NotificationController {
  static async getNotifications(req, res) {
    try {
      const userId = req.user.id;
      const notifications = await db('notifications')
        .where({ user_id: userId })
        .orderBy('created_at', 'desc')
        .limit(50);

      const unreadCount = await db('notifications')
        .where({ user_id: userId, is_read: 0 })
        .count('id as count')
        .first();

      return res.status(200).json({
        success: true,
        data: notifications,
        unreadCount: parseInt(unreadCount.count || 0)
      });
    } catch (error) {
      return res.status(500).json({ success: false, message: 'Failed to fetch notifications', error: error.message });
    }
  }

  static async markAsRead(req, res) {
    try {
      const { id } = req.params;
      const userId = req.user.id;

      await db('notifications')
        .where({ id, user_id: userId })
        .update({ is_read: 1 });

      return res.status(200).json({ success: true, message: 'Notification marked as read' });
    } catch (error) {
      return res.status(500).json({ success: false, message: 'Failed to update notification', error: error.message });
    }
  }

  static async markAllAsRead(req, res) {
    try {
      const userId = req.user.id;

      await db('notifications')
        .where({ user_id: userId, is_read: 0 })
        .update({ is_read: 1 });

      return res.status(200).json({ success: true, message: 'All notifications marked as read' });
    } catch (error) {
      return res.status(500).json({ success: false, message: 'Failed to update notifications', error: error.message });
    }
  }
}

module.exports = NotificationController;
