/* ==========================================
   MASTER JAVASCRIPT TEMPLATE
   ========================================== */

// 1. DYNAMIC OPEN/CLOSED INDICATOR SETUP
// EDIT: Change the hours below to match your client's weekly timings
const SHOP_HOURS = {
  // Day: Array of [OpenHour, OpenMinute, CloseHour, CloseMinute] shifts (24-hour format)
  1: [[10, 0, 14, 0], [17, 0, 21, 0]], // Monday
  2: [[10, 0, 14, 0], [17, 0, 21, 0]], // Tuesday
  3: [[10, 0, 14, 0], [17, 0, 21, 0]], // Wednesday
  4: [[10, 0, 14, 0], [17, 0, 21, 0]], // Thursday
  5: [[10, 0, 14, 0], [17, 0, 21, 0]], // Friday
  6: [[10, 0, 14, 0], [17, 0, 21, 0]], // Saturday
  0: [[10, 0, 14, 0], [17, 0, 21, 0]]  // Sunday (Clinic open all days for consultations)
};

function formatTime(h, m) {
  const ampm = h >= 12 ? 'PM' : 'AM';
  const hours12 = h % 12 || 12;
  const minutesStr = m < 10 ? '0' + m : m;
  return `${hours12}:${minutesStr} ${ampm}`;
}

function checkShopStatus() {
  const statusBadge = document.getElementById('shop-status-badge');
  if (!statusBadge) return;

  const now = new Date();
  const day = now.getDay(); // 0 = Sunday, 1 = Monday, etc.
  const hours = now.getHours();
  const minutes = now.getMinutes();

  const todayHours = SHOP_HOURS[day];

  if (!todayHours || todayHours.length === 0) {
    statusBadge.innerText = "Closed Now";
    statusBadge.className = "status-badge closed";
    return;
  }

  const currentMinutes = (hours * 60) + minutes;
  let isOpen = false;
  let activeShift = null;
  let nextShiftToday = null;

  for (const shift of todayHours) {
    const [openH, openM, closeH, closeM] = shift;
    const openMinutes = (openH * 60) + openM;
    const closeMinutes = (closeH * 60) + closeM;

    if (currentMinutes >= openMinutes && currentMinutes < closeMinutes) {
      isOpen = true;
      activeShift = shift;
      break;
    } else if (openMinutes > currentMinutes) {
      if (!nextShiftToday || openMinutes < (nextShiftToday[0] * 60 + nextShiftToday[1])) {
        nextShiftToday = shift;
      }
    }
  }

  const statusText = document.querySelector('.status-text');

  if (isOpen && activeShift) {
    const [,, closeH, closeM] = activeShift;
    statusBadge.innerText = "Open Now";
    statusBadge.className = "status-badge open";
    if (statusText) {
      statusText.innerHTML = `Consultation Hours: 10:00 AM - 2:00 PM &amp; 5:00 PM - 9:00 PM (Closes at ${formatTime(closeH, closeM)})`;
    }
  } else {
    statusBadge.innerText = "Closed Now";
    statusBadge.className = "status-badge closed";
    if (statusText) {
      if (nextShiftToday) {
        const [openH, openM] = nextShiftToday;
        statusText.innerHTML = `Closed Now — Next session opens today at ${formatTime(openH, openM)}`;
      } else {
        statusText.innerHTML = `Closed Now — Morning session opens tomorrow at 10:00 AM`;
      }
    }
  }
}

// 1b. SCROLL EVENT LISTENERS (Frosted Glass & Progress bar)
document.addEventListener('scroll', () => {
  const header = document.getElementById('main-header');
  const scrollBar = document.getElementById('scroll-bar');
  
  if (!header) return;

  // Frosted glass toggle on scroll
  if (window.scrollY > 40) {
    header.classList.add('scrolled');
  } else {
    header.classList.remove('scrolled');
  }

  // Scroll progress bar width calculation
  const windowHeight = document.documentElement.scrollHeight - document.documentElement.clientHeight;
  if (windowHeight > 0 && scrollBar) {
    const scrollPercent = (window.scrollY / windowHeight) * 100;
    scrollBar.style.width = scrollPercent + '%';
  }
});

// Run status check when page loads
window.addEventListener('DOMContentLoaded', checkShopStatus);


// 2. GOOGLE SHEETS REVIEW SUBMISSION (No Backend)
// ==========================================
// Paste the code below inside your Google Sheet -> Extensions -> Apps Script:
/*
function doPost(e) {
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();
  var name = "";
  var rating = "";
  var message = "";
  
  if (e.postData && e.postData.contents) {
    var data = JSON.parse(e.postData.contents);
    name = data.name;
    rating = data.rating;
    message = data.message;
  }
  
  sheet.appendRow([new Date(), name, rating, message]);
  
  return ContentService.createTextOutput(JSON.stringify({ "status": "success" }))
    .setMimeType(ContentService.MimeType.JSON)
    .setHeader("Access-Control-Allow-Origin", "*");
}
*/

// EDIT: Change this to your deployed Google Apps Script Web App URL
const GOOGLE_SHEET_URL = "YOUR_GOOGLE_APPS_SCRIPT_WEB_APP_URL_HERE"; 

function submitReviewToSheets() {
  const nameInput = document.getElementById('cust-name');
  const ratingInput = document.getElementById('cust-rating');
  const msgInput = document.getElementById('cust-msg');
  const submitBtn = document.getElementById('submit-review-btn');
  const successMsg = document.getElementById('review-success-msg');

  if (!nameInput || !ratingInput || !msgInput || !submitBtn || !successMsg) return;

  const name = nameInput.value.trim();
  const rating = ratingInput.value;
  const message = msgInput.value.trim();

  // Validation
  if (!name) {
    alert("Please enter your name!");
    nameInput.focus();
    return;
  }
  if (!message) {
    alert("Please write your review feedback!");
    msgInput.focus();
    return;
  }

  // Update button to show progress
  submitBtn.disabled = true;
  submitBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Submitting...';

  // Prepare payload
  const payload = {
    name: name,
    rating: rating,
    message: message
  };

  // POST data to Google Sheets via fetch (using text/plain to avoid preflight CORS check)
  fetch(GOOGLE_SHEET_URL, {
    method: "POST",
    mode: "no-cors", // Crucial for Google Apps Script redirect to pass without CORS blocking
    headers: {
      "Content-Type": "text/plain"
    },
    body: JSON.stringify(payload)
  })
  .then(() => {
    // Show success message
    submitBtn.style.display = 'none';
    successMsg.style.display = 'block';
    
    // Clear inputs
    nameInput.value = "";
    msgInput.value = "";
  })
  .catch((error) => {
    console.error("Error submitting review:", error);
    alert("Something went wrong! Please try again.");
    submitBtn.disabled = false;
    submitBtn.innerHTML = '<i class="fa-solid fa-paper-plane"></i> Submit Feedback';
  });
}

// 3. INTERACTIVE STAR SELECTION SYSTEM
document.addEventListener('DOMContentLoaded', () => {
  const stars = document.querySelectorAll('.star-rating .star-icon');
  const ratingInput = document.getElementById('cust-rating');

  if (!stars.length || !ratingInput) return;

  stars.forEach(star => {
    star.addEventListener('click', () => {
      const selectedValue = parseInt(star.getAttribute('data-value'));
      
      // Update hidden input value
      ratingInput.value = selectedValue + " Stars";
      
      // Toggle selected state for all stars
      stars.forEach(s => {
        const starValue = parseInt(s.getAttribute('data-value'));
        if (starValue <= selectedValue) {
          s.classList.add('selected');
        } else {
          s.classList.remove('selected');
        }
      });
    });
  });
});

// 4. SCROLL REVEAL (ALIVE EFFECT)
document.addEventListener('DOMContentLoaded', () => {
  const revealElements = document.querySelectorAll('.reveal');

  if (!revealElements.length) return;

  const observer = new IntersectionObserver((entries, observer) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('active');
        // Stop observing once animated
        observer.unobserve(entry.target);
      }
    });
  }, {
    threshold: 0.1, // Trigger when 10% of the element is visible
    rootMargin: "0px 0px -40px 0px" // Trigger slightly before it enters fully
  });

  revealElements.forEach(element => {
    observer.observe(element);
  });
});
