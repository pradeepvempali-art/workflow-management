const { Subject } = require('rxjs');

// A simple in-memory channel. When a notification is saved, it is
// published here, and every open live connection hears about it.
// Note: this works for one backend server. If you later run several
// backend servers, replace this with Redis pub/sub.
const notificationEvents = new Subject();

function publishNotification(notification) {
  if (!notification || !notification.recipientId) return;

  notificationEvents.next({
    recipientId: notification.recipientId,
    // Send only what the pop-up needs
    notification: {
      id: notification.id,
      title: notification.title,
      message: notification.message,
      type: notification.type,
      createdAt: notification.createdAt,
      actor: notification.actor
        ? {
            firstName: notification.actor.firstName,
            lastName: notification.actor.lastName,
          }
        : null,
    },
  });
}

module.exports = { notificationEvents, publishNotification };
