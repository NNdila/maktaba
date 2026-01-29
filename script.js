// Global state
let currentUser = null;
let books = [];
let currentFilter = 'all';
let currentBookId = null;

// Initialize app
document.addEventListener('DOMContentLoaded', () => {
    checkAuth();
    initializeEventListeners();
});

// Authentication
function checkAuth() {
    const user = localStorage.getItem('currentUser');
    if (user) {
        currentUser = JSON.parse(user);
        showMainApp();
        loadBooks();
        initializeWeather();
    } else {
        showAuthScreen();
    }
}

function showAuthScreen() {
    document.getElementById('authScreen').style.display = 'flex';
    document.getElementById('mainApp').classList.add('hidden');
}

function showMainApp() {
    document.getElementById('authScreen').style.display = 'none';
    document.getElementById('mainApp').classList.remove('hidden');
}

// Event Listeners
function initializeEventListeners() {
    // Auth form switching
    document.getElementById('showSignup').addEventListener('click', () => {
        document.getElementById('loginForm').classList.remove('active');
        document.getElementById('signupForm').classList.add('active');
    });

    document.getElementById('showLogin').addEventListener('click', () => {
        document.getElementById('signupForm').classList.remove('active');
        document.getElementById('loginForm').classList.add('active');
    });

    // Auth form submissions
    document.getElementById('loginForm').addEventListener('submit', handleLogin);
    document.getElementById('signupForm').addEventListener('submit', handleSignup);
    document.getElementById('logoutBtn').addEventListener('click', handleLogout);

    // Main app buttons
    document.getElementById('addBookBtn').addEventListener('click', () => openModal('addBookModal'));
    document.getElementById('statsBtn').addEventListener('click', openStatsModal);
    document.getElementById('quoteBtn').addEventListener('click', openQuoteModal);

    // Modal close buttons
    document.querySelectorAll('.modal-close').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.target.closest('.modal').classList.remove('active');
        });
    });

    // Click outside modal to close
    document.querySelectorAll('.modal').forEach(modal => {
        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                modal.classList.remove('active');
            }
        });
    });

    // Add book form
    document.getElementById('addBookForm').addEventListener('submit', handleAddBook);

    // Star rating
    const stars = document.querySelectorAll('.star');
    stars.forEach(star => {
        star.addEventListener('click', handleStarClick);
        star.addEventListener('mouseenter', handleStarHover);
    });

    document.getElementById('starRating').addEventListener('mouseleave', () => {
        const currentRating = parseInt(document.getElementById('bookRating').value) || 0;
        updateStars(currentRating);
    });

    // Filter buttons
    document.querySelectorAll('.filter-btn').forEach(btn => {
        btn.addEventListener('click', handleFilterClick);
    });

    // Quote reveal
    document.getElementById('revealQuote').addEventListener('click', revealRandomQuote);

    // Book detail actions
    document.getElementById('toggleAU').addEventListener('click', toggleAU);
    document.getElementById('cleanBook').addEventListener('click', cleanBook);
    document.getElementById('deleteBook').addEventListener('click', deleteBook);
}

// Authentication handlers
function handleLogin(e) {
    e.preventDefault();
    const email = document.getElementById('loginEmail').value;
    const password = document.getElementById('loginPassword').value;

    const users = JSON.parse(localStorage.getItem('users') || '[]');
    const user = users.find(u => u.email === email && u.password === password);

    if (user) {
        currentUser = user;
        localStorage.setItem('currentUser', JSON.stringify(user));
        showMainApp();
        loadBooks();
        initializeWeather();
    } else {
        alert('Invalid email or password');
    }
}

function handleSignup(e) {
    e.preventDefault();
    const name = document.getElementById('signupName').value;
    const email = document.getElementById('signupEmail').value;
    const password = document.getElementById('signupPassword').value;

    const users = JSON.parse(localStorage.getItem('users') || '[]');
    
    if (users.find(u => u.email === email)) {
        alert('Email already exists');
        return;
    }

    const newUser = { name, email, password, id: Date.now() };
    users.push(newUser);
    localStorage.setItem('users', JSON.stringify(users));

    currentUser = newUser;
    localStorage.setItem('currentUser', JSON.stringify(newUser));
    showMainApp();
    loadBooks();
    initializeWeather();
}

function handleLogout() {
    currentUser = null;
    localStorage.removeItem('currentUser');
    showAuthScreen();
    books = [];
}

// Book management
function loadBooks() {
    const savedBooks = localStorage.getItem(`books_${currentUser.id}`);
    books = savedBooks ? JSON.parse(savedBooks) : [];
    renderBooks();
    checkDustyBooks();
}

function saveBooks() {
    localStorage.setItem(`books_${currentUser.id}`, JSON.stringify(books));
}

function handleAddBook(e) {
    e.preventDefault();

    const book = {
        id: Date.now(),
        title: document.getElementById('bookTitle').value,
        author: document.getElementById('bookAuthor').value,
        category: document.getElementById('bookCategory').value,
        status: document.getElementById('bookStatus').value,
        pages: parseInt(document.getElementById('bookPages').value),
        rating: parseInt(document.getElementById('bookRating').value),
        coverUrl: document.getElementById('bookCover').value,
        quote: document.getElementById('bookQuote').value,
        alternateUniverse: document.getElementById('bookAU').value,
        dateAdded: new Date().toISOString(),
        lastOpened: new Date().toISOString()
    };

    books.push(book);
    saveBooks();
    renderBooks();
    
    document.getElementById('addBookModal').classList.remove('active');
    document.getElementById('addBookForm').reset();
    document.getElementById('bookRating').value = '0';
    updateStars(0);
}

function renderBooks() {
    // Clear all shelves
    document.querySelectorAll('.books-row').forEach(row => row.innerHTML = '');

    // Filter books
    const filteredBooks = currentFilter === 'all' 
        ? books 
        : books.filter(book => book.category === currentFilter);

    // Render books to appropriate shelves
    filteredBooks.forEach(book => {
        const bookElement = createBookSpine(book);
        const shelf = document.querySelector(`.books-row[data-status="${book.status}"]`);
        if (shelf) {
            shelf.appendChild(bookElement);
        }
    });
}

function createBookSpine(book) {
    const spine = document.createElement('div');
    spine.className = 'book-spine';
    spine.dataset.id = book.id;
    spine.dataset.category = book.category;
    
    // Calculate width based on pages (width = pages × 0.1px)
    const width = Math.max(book.pages * 0.1, 30); // Minimum 30px
    spine.style.width = `${width}px`;

    const content = document.createElement('div');
    content.className = 'book-spine-content';

    const title = document.createElement('div');
    title.className = 'book-title';
    title.textContent = book.title;

    const author = document.createElement('div');
    author.className = 'book-author';
    author.textContent = book.author;

    const rating = document.createElement('div');
    rating.className = 'book-rating';
    rating.textContent = book.rating ? '⭐'.repeat(book.rating) : '';

    content.appendChild(title);
    content.appendChild(author);
    if (book.rating) content.appendChild(rating);
    spine.appendChild(content);

    spine.addEventListener('click', () => openBookDetail(book.id));

    return spine;
}

function openBookDetail(bookId) {
    currentBookId = bookId;
    const book = books.find(b => b.id === bookId);
    if (!book) return;

    // Update last opened
    book.lastOpened = new Date().toISOString();
    saveBooks();

    // Populate modal
    document.getElementById('detailTitle').textContent = book.title;
    document.getElementById('detailAuthor').textContent = book.author;
    document.getElementById('detailCategory').textContent = book.category;
    document.getElementById('detailStatus').textContent = book.status;
    document.getElementById('detailPages').textContent = book.pages;
    document.getElementById('detailRating').textContent = book.rating ? '⭐'.repeat(book.rating) : 'Not rated';

    const quoteSection = document.getElementById('detailQuoteSection');
    const quoteText = document.getElementById('detailQuote');
    if (book.quote) {
        quoteSection.style.display = 'block';
        quoteText.textContent = book.quote;
    } else {
        quoteSection.style.display = 'none';
    }

    const auSection = document.getElementById('detailAU');
    const auText = document.getElementById('detailAUText');
    const toggleAUBtn = document.getElementById('toggleAU');
    if (book.alternateUniverse) {
        toggleAUBtn.style.display = 'inline-block';
        auText.textContent = book.alternateUniverse;
    } else {
        toggleAUBtn.style.display = 'none';
    }
    auSection.classList.add('hidden');

    openModal('bookDetailModal');

    // Remove dusty effect
    const spineElement = document.querySelector(`.book-spine[data-id="${bookId}"]`);
    if (spineElement) {
        spineElement.classList.remove('dusty');
    }

    renderBooks();
}

function toggleAU() {
    const auSection = document.getElementById('detailAU');
    const mainSection = document.getElementById('detailMain');
    const btn = document.getElementById('toggleAU');

    if (auSection.classList.contains('hidden')) {
        auSection.classList.remove('hidden');
        mainSection.style.opacity = '0.3';
        btn.textContent = 'Show Original';
    } else {
        auSection.classList.add('hidden');
        mainSection.style.opacity = '1';
        btn.textContent = 'Show AU';
    }
}

function cleanBook() {
    if (!currentBookId) return;
    
    const book = books.find(b => b.id === currentBookId);
    if (book) {
        book.lastOpened = new Date().toISOString();
        saveBooks();
        renderBooks();
    }
    
    document.getElementById('bookDetailModal').classList.remove('active');
}

function deleteBook() {
    if (!currentBookId) return;
    
    if (confirm('Are you sure you want to delete this book from your library?')) {
        books = books.filter(b => b.id !== currentBookId);
        saveBooks();
        renderBooks();
        document.getElementById('bookDetailModal').classList.remove('active');
    }
}

// Dusty books effect
function checkDustyBooks() {
    const now = new Date();
    const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

    books.forEach(book => {
        const lastOpened = new Date(book.lastOpened);
        const spineElement = document.querySelector(`.book-spine[data-id="${book.id}"]`);
        
        if (spineElement && lastOpened < thirtyDaysAgo) {
            spineElement.classList.add('dusty');
        }
    });
}

// Star rating
function handleStarClick(e) {
    const rating = parseInt(e.target.dataset.rating);
    document.getElementById('bookRating').value = rating;
    updateStars(rating);
}

function handleStarHover(e) {
    const rating = parseInt(e.target.dataset.rating);
    updateStars(rating);
}

function updateStars(rating) {
    const stars = document.querySelectorAll('.star');
    stars.forEach((star, index) => {
        if (index < rating) {
            star.classList.add('active');
            star.textContent = '★';
        } else {
            star.classList.remove('active');
            star.textContent = '☆';
        }
    });
}

// Filters
function handleFilterClick(e) {
    document.querySelectorAll('.filter-btn').forEach(btn => btn.classList.remove('active'));
    e.target.classList.add('active');
    currentFilter = e.target.dataset.category;
    renderBooks();
}

// Stats Dashboard
function openStatsModal() {
    calculateStats();
    openModal('statsModal');
}

function calculateStats() {
    const totalBooks = books.length;
    document.getElementById('totalBooks').textContent = totalBooks;

    // Books completed this month
    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const monthlyBooks = books.filter(book => {
        const completedDate = new Date(book.lastOpened);
        return book.status === 'Completed' && completedDate >= monthStart;
    }).length;
    document.getElementById('monthlyBooks').textContent = monthlyBooks;

    // Total pages
    const totalPages = books.reduce((sum, book) => sum + book.pages, 0);
    document.getElementById('totalPages').textContent = totalPages.toLocaleString();

    // Average rating
    const ratedBooks = books.filter(book => book.rating > 0);
    const avgRating = ratedBooks.length > 0
        ? (ratedBooks.reduce((sum, book) => sum + book.rating, 0) / ratedBooks.length).toFixed(1)
        : 0;
    document.getElementById('avgRating').textContent = avgRating + '⭐';

    // Genre chart
    renderGenreChart();
}

function renderGenreChart() {
    const ctx = document.getElementById('genreChart').getContext('2d');
    
    // Count books by category
    const categoryCounts = {};
    books.forEach(book => {
        categoryCounts[book.category] = (categoryCounts[book.category] || 0) + 1;
    });

    const labels = Object.keys(categoryCounts);
    const data = Object.values(categoryCounts);

    // Destroy existing chart if it exists
    if (window.genreChartInstance) {
        window.genreChartInstance.destroy();
    }

    window.genreChartInstance = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: labels,
            datasets: [{
                data: data,
                backgroundColor: [
                    'rgba(200, 119, 191, 0.8)', // Marigold
                    'rgba(48, 184, 178, 0.8)',  // Lagoon
                    'rgba(243, 89, 0, 0.8)',    // Persimmon
                    'rgba(109, 118, 54, 0.8)'   // Khaki
                ],
                borderColor: [
                    'rgba(200, 119, 191, 1)',
                    'rgba(48, 184, 178, 1)',
                    'rgba(243, 89, 0, 1)',
                    'rgba(109, 118, 54, 1)'
                ],
                borderWidth: 2
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: true,
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: {
                        color: '#fff',
                        font: {
                            family: "'Bellota Text', cursive",
                            size: 14
                        }
                    }
                }
            }
        }
    });
}

// Quote Graveyard
function openQuoteModal() {
    openModal('quoteModal');
    revealRandomQuote();
}

function revealRandomQuote() {
    const booksWithQuotes = books.filter(book => book.quote && book.quote.trim() !== '');
    
    const quoteText = document.querySelector('.quote-text');
    const quoteSource = document.querySelector('.quote-source');

    if (booksWithQuotes.length === 0) {
        quoteText.textContent = 'No quotes saved yet. Add quotes to your books to see them here!';
        quoteSource.textContent = '';
        return;
    }

    const randomBook = booksWithQuotes[Math.floor(Math.random() * booksWithQuotes.length)];
    
    // Fade out
    quoteText.style.opacity = '0';
    quoteSource.style.opacity = '0';

    setTimeout(() => {
        quoteText.textContent = `"${randomBook.quote}"`;
        quoteSource.textContent = `— ${randomBook.title} by ${randomBook.author}`;
        
        // Fade in
        quoteText.style.transition = 'opacity 0.6s ease';
        quoteSource.style.transition = 'opacity 0.6s ease';
        quoteText.style.opacity = '1';
        quoteSource.style.opacity = '1';
    }, 300);
}

// Weather API
async function initializeWeather() {
    const apiKey = '8c8e1b67abc8f0c6fb5a3c0d8f2a1e3e'; // Demo API key - replace with your own
    const city = 'Nairobi';
    const url = `https://api.openweathermap.org/data/2.5/weather?q=${city}&appid=${apiKey}&units=metric`;

    try {
        const response = await fetch(url);
        const data = await response.json();

        updateWeatherDisplay(data);
        updateLightingBasedOnWeather(data);
    } catch (error) {
        console.log('Weather data unavailable:', error);
        // Fallback to default display
        document.querySelector('.weather-icon').textContent = '🌤️';
        document.querySelector('.weather-temp').textContent = 'Weather';
        document.querySelector('.weather-desc').textContent = 'Unavailable';
    }
}

function updateWeatherDisplay(data) {
    const weatherIcon = document.querySelector('.weather-icon');
    const weatherTemp = document.querySelector('.weather-temp');
    const weatherDesc = document.querySelector('.weather-desc');
    const rainOverlay = document.getElementById('rainOverlay');

    // Temperature
    weatherTemp.textContent = `${Math.round(data.main.temp)}°C`;
    weatherDesc.textContent = data.weather[0].description;

    // Icon based on weather
    const weatherCode = data.weather[0].main.toLowerCase();
    const iconMap = {
        'clear': '☀️',
        'clouds': '☁️',
        'rain': '🌧️',
        'drizzle': '🌦️',
        'thunderstorm': '⛈️',
        'snow': '❄️',
        'mist': '🌫️',
        'fog': '🌫️'
    };
    weatherIcon.textContent = iconMap[weatherCode] || '🌤️';

    // Rain effect
    if (weatherCode.includes('rain') || weatherCode.includes('drizzle')) {
        rainOverlay.classList.add('active');
    } else {
        rainOverlay.classList.remove('active');
    }
}

function updateLightingBasedOnWeather(data) {
    const mainApp = document.getElementById('mainApp');
    const hour = new Date().getHours();
    const weatherCode = data.weather[0].main.toLowerCase();

    // Time-based lighting
    if (hour >= 6 && hour < 12) {
        // Morning - bright
        mainApp.style.filter = 'brightness(1.1)';
    } else if (hour >= 12 && hour < 18) {
        // Afternoon - normal to bright
        mainApp.style.filter = 'brightness(1.15)';
    } else if (hour >= 18 && hour < 21) {
        // Evening - slightly dim
        mainApp.style.filter = 'brightness(0.9)';
    } else {
        // Night - dim
        mainApp.style.filter = 'brightness(0.7)';
    }

    // Weather-based adjustments
    if (weatherCode.includes('rain') || weatherCode.includes('storm')) {
        mainApp.style.filter = 'brightness(0.8) contrast(1.1)';
    } else if (weatherCode.includes('cloud')) {
        mainApp.style.filter = 'brightness(0.95) saturate(0.9)';
    }
}

// Modal helpers
function openModal(modalId) {
    document.getElementById(modalId).classList.add('active');
}

// Update weather every 10 minutes
setInterval(() => {
    if (currentUser) {
        initializeWeather();
    }
}, 600000);

// Check dusty books daily
setInterval(() => {
    if (currentUser) {
        checkDustyBooks();
    }
}, 86400000);