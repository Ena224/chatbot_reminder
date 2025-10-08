// 08.09.2025 - Clean script.js with reminders and notifications

// Ask for notification permission on load
document.addEventListener("DOMContentLoaded", () => {
  if ("Notification" in window) {
    Notification.requestPermission().then(permission => {
      if (permission !== "granted") {
        console.log("Notifications not granted by user.");
      }
    });
  }
});

// Send desktop notification
function sendDesktopNotification(title, body) {
  if (!("Notification" in window)) {
    console.log("This browser does not support desktop notifications.");
    return;
  }

  if (Notification.permission === "granted") {
    new Notification(title, {
      body: body,
      icon: "https://thumbs.dreamstime.com/b/cute-blue-robot-artist-holding-paintbrushes-colorful-art-studio-cute-blue-robot-artist-holding-paintbrushes-colorful-art-373916419.jpg" // optional icon path
    });
  }
}

// Chat message count & selected file vars
let messageCount = 0;
let selectedFile = null;

// Scroll chat to bottom helper
function scrollToBottom() {
  const chatContainer = document.getElementById("chatContainer");
  chatContainer.scrollTop = chatContainer.scrollHeight;
}

// Append message to chat container
function appendMessage(sender, message, id = null) {
  const messageHtml = `
    <div class="message ${sender}">
      <div class="msg-header">${capitalizeFirstLetter(sender)}</div>
      <div class="msg-body" ${id ? `id="${id}"` : ""}>${message}</div>
    </div>
  `;
  document.getElementById("chatContainer").insertAdjacentHTML('beforeend', messageHtml);
  scrollToBottom();
}

// Capitalize first letter helper
function capitalizeFirstLetter(string) {
  return string.charAt(0).toUpperCase() + string.slice(1);
}

// Add reminder to localStorage
function addReminder(time, title, body) {
  const reminders = JSON.parse(localStorage.getItem("reminders") || "[]");
  reminders.push({ time, title, body, sent: false });
  localStorage.setItem("reminders", JSON.stringify(reminders));
}

// Check reminders each minute
function checkReminders() {
  const now = new Date();
  const currentTime = now.getHours().toString().padStart(2, "0") + ":" +
                      now.getMinutes().toString().padStart(2, "0");

  let reminders = JSON.parse(localStorage.getItem("reminders") || "[]");
  let updated = false;

  reminders.forEach(reminder => {
    if (!reminder.sent && reminder.time === currentTime) {
      sendDesktopNotification(reminder.title, reminder.body);
      appendMessage("model", `⏰ ${reminder.title} - ${reminder.body}`);
      reminder.sent = true;
      updated = true;
    }
  });

  if (updated) {
    localStorage.setItem("reminders", JSON.stringify(reminders));
  }
}

// Detect reminder command in chat input
function detectReminderCommand(text) {
  const match = text.match(/remind me at (\d{1,2}:\d{2}) to (.+)/i);
  if (match) {
    let time = match[1].padStart(5, '0'); // pad time if needed (e.g. 5:8 -> 05:08)
    let message = match[2];
    addReminder(time, "Reminder", message);
    appendMessage("model", ` Reminder set for ${time} — "${message}"`);
    return true;
  }
  return false;
}

// Send message function (called on click/send)
function sendMessage() {
  const inputField = document.getElementById("text");
  const rawText = inputField.value.trim();

  if (!rawText && !selectedFile) return;

  appendMessage("user", rawText || "File Sent");

  // Check if it's a reminder command
  if (detectReminderCommand(rawText)) {
    inputField.value = "";
    selectedFile = null;
    return; // don't send to AI
  }

  inputField.value = "";

  // Normal flow: send message to server
  const formData = new FormData();
  formData.append("msg", rawText);
  if (selectedFile) {
    formData.append("file", selectedFile);
  }

  fetchBotResponse(formData);
}

// Fetch response from server
function fetchBotResponse(formData) {
  fetch("/get", {
    method: "POST",
    body: formData,
  })
    .then(response => response.text())
    .then(data => displayBotResponse(data))
    .catch(() => displayError())
    .finally(() => {
      selectedFile = null;
    });
}

// Display bot response with typewriter effect
function displayBotResponse(data) {
  const botMessageId = `botMessage-${messageCount++}`;
  appendMessage("model", "", botMessageId);

  const botMessageDiv = document.getElementById(botMessageId);
  botMessageDiv.textContent = "";

  let index = 0;
  const interval = setInterval(() => {
    if (index < data.length) {
      botMessageDiv.textContent += data[index++];
    } else {
      clearInterval(interval);
    }
  }, 30);
}

// Display error message
function displayError() {
  appendMessage("model error", "Failed to fetch a response from the server.");
}

// Attach event listeners for buttons and input
function attachEventListeners() {
  const sendButton = document.getElementById("send");
  const inputField = document.getElementById("text");
  const attachmentButton = document.getElementById("attachment");
  const fileInput = document.getElementById("fileInput");

  sendButton.addEventListener("click", sendMessage);

  inputField.addEventListener("keypress", (event) => {
    if (event.key === "Enter") {
      sendMessage();
    }
  });

  attachmentButton.addEventListener("click", () => {
    fileInput.click();
  });

  fileInput.addEventListener("change", (event) => {
    selectedFile = event.target.files[0];
    appendMessage("user", `Selected File: ${selectedFile.name}`);
  });
}

// Initialize chat and reminder checking on DOM load
document.addEventListener("DOMContentLoaded", () => {
  attachEventListeners();
  checkReminders(); // check immediately on load
  setInterval(checkReminders, 60 * 1000); // check every minute
});
// too delete REMINDER OVER 50 :))))))
const MAX_REMINDERS = 50; // limit to prevent bloat

// Add a reminder with limit enforcement
function addReminder(time, title, body) {
  let reminders = JSON.parse(localStorage.getItem("reminders") || "[]");

  reminders.push({ time, title, body, sent: false });

  // Enforce max limit — keep only the last MAX_REMINDERS
  if (reminders.length > MAX_REMINDERS) {
    reminders = reminders.slice(-MAX_REMINDERS);
  }

  localStorage.setItem("reminders", JSON.stringify(reminders));
}

// Check reminders every minute and clean up
setInterval(() => {
  const now = new Date();
  const currentTime = now.getHours().toString().padStart(2, "0") + ":" + 
                      now.getMinutes().toString().padStart(2, "0");

  let reminders = JSON.parse(localStorage.getItem("reminders") || "[]");
  let changed = false;

  reminders.forEach(reminder => {
    if (!reminder.sent && reminder.time === currentTime) {
      sendDesktopNotification(reminder.title, reminder.body);
      appendMessage("model", `⏰ ${reminder.title} - ${reminder.body}`);
      reminder.sent = true;
      changed = true;
    }
  });

  // Remove all sent reminders to free space
  if (changed) {
    reminders = reminders.filter(r => !r.sent);
    localStorage.setItem("reminders", JSON.stringify(reminders));
  }

}, 60 * 1000);
