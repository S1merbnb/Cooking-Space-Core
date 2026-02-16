// API Configuration
const API_URL = window.location.hostname === 'localhost' 
    ? 'http://localhost:3000/api' 
    : '/api';

// Global State
let currentUser = null;
let token = localStorage.getItem('token');
let socket = null;

// Initialize Socket.io
function initializeSocket() {
    const socketUrl = window.location.hostname === 'localhost' 
        ? 'http://localhost:3000' 
        : window.location.origin;
    
    socket = io(socketUrl, {
        auth: { token: token }
    });

    socket.on('connect', () => {
        console.log('Socket connected');
        // Authenticate user for personalized notifications
        if (currentUser) {
            socket.emit('authenticate', currentUser.id);
        }
    });

    // Listen for new booking notifications
    socket.on('booking:created', (data) => {
        console.log('Booking created event:', data);
        // Only show notification if this user is the kitchen owner
        if (currentUser && currentUser.role === 'KITCHEN_OWNER' && currentUser.id === data.ownerId) {
            showNotification(`New booking request for ${data.booking.kitchen_name}!`, 'info');
            loadMyBookings();
        }
        // If admin, refresh admin bookings
        if (currentUser && currentUser.role === 'ADMIN') {
            loadAdminBookings();
        }
    });

    // Listen for booking status changes
    socket.on('booking:statusChanged', (data) => {
        console.log('Booking status changed event:', data);
        // Show notification if this user is the chef or owner
        if (currentUser && (currentUser.id === data.chefId || currentUser.id === data.ownerId)) {
            showNotification(`Booking status updated to ${data.status}`, 'info');
            loadMyBookings();
        }
        // If admin, refresh admin bookings
        if (currentUser && currentUser.role === 'ADMIN') {
            loadAdminBookings();
        }
    });

    // Listen for kitchen verification
    socket.on('kitchen:verified', (data) => {
        console.log('Kitchen verified event:', data);
        // Show notification if this user is the owner
        if (currentUser && currentUser.id === data.ownerId) {
            showNotification(`Your kitchen "${data.kitchen.name}" has been ${data.isVerified ? 'verified' : 'rejected'}`, data.isVerified ? 'success' : 'error');
        }
        // Refresh kitchens list for everyone
        loadKitchens();
        // If admin, refresh admin kitchens
        if (currentUser && currentUser.role === 'ADMIN') {
            loadAdminKitchens();
        }
    });

    // Listen for new kitchen creation
    socket.on('kitchen:created', (data) => {
        console.log('Kitchen created event:', data);
        // If admin, refresh admin kitchens list
        if (currentUser && currentUser.role === 'ADMIN') {
            showNotification(`New kitchen listing: ${data.kitchen.name}`, 'info');
            loadAdminKitchens();
        }
    });
}

// Utility Functions
function showNotification(message, type = 'info') {
    const notification = document.createElement('div');
    notification.className = `notification ${type}`;
    notification.innerHTML = `<p>${message}</p>`;
    document.getElementById('notifications').appendChild(notification);
    
    setTimeout(() => {
        notification.style.animation = 'slideIn 0.3s reverse';
        setTimeout(() => notification.remove(), 300);
    }, 5000);
}

async function apiRequest(endpoint, method = 'GET', data = null) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 10000); // 10 second timeout
    
    const options = {
        method,
        headers: {
            'Content-Type': 'application/json'
        },
        signal: controller.signal
    };

    if (token) {
        options.headers['Authorization'] = `Bearer ${token}`;
    }

    if (data) {
        options.body = JSON.stringify(data);
    }

    try {
        const response = await fetch(`${API_URL}${endpoint}`, options);
        clearTimeout(timeoutId);
        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.message || 'Request failed');
        }

        return result;
    } catch (error) {
        clearTimeout(timeoutId);
        if (error.name === 'AbortError') {
            throw new Error('Request timeout - server not responding');
        }
        console.error('API Error:', error);
        throw error;
    }
}

function formatDate(dateString) {
    return new Date(dateString).toLocaleString();
}

function formatTime(timeString) {
    return timeString.substring(0, 5);
}

function calculateDuration(start, end) {
    const startDate = new Date(start);
    const endDate = new Date(end);
    const hours = (endDate - startDate) / (1000 * 60 * 60);
    return hours.toFixed(1);
}

// Modal Functions
function openModal(modalId) {
    document.getElementById(modalId).style.display = 'block';
}

function closeModal(modalId) {
    document.getElementById(modalId).style.display = 'none';
}

// Navigation
function showSection(sectionId) {
    document.querySelectorAll('.section').forEach(section => {
        section.style.display = 'none';
    });
    
    document.querySelectorAll('.nav-link').forEach(link => {
        link.classList.remove('active');
    });
    
    const section = document.getElementById(sectionId);
    if (section) {
        section.style.display = 'block';
    }
    
    const navLink = document.querySelector(`[href="#${sectionId}"]`);
    if (navLink) {
        navLink.classList.add('active');
    }
}

// Authentication Functions
async function login(email, password) {
    try {
        const result = await apiRequest('/auth/login', 'POST', { email, password });
        token = result.data.token;
        localStorage.setItem('token', token);
        currentUser = result.data.user;
        
        closeModal('loginModal');
        updateUIForUser();
        loadDashboard();
        initializeSocket();
        showNotification('Login successful!', 'success');
    } catch (error) {
        document.getElementById('loginError').textContent = error.message;
    }
}

async function register(name, email, password, role) {
    try {
        const result = await apiRequest('/auth/register', 'POST', { 
            name, email, password, role 
        });
        token = result.data.token;
        localStorage.setItem('token', token);
        currentUser = result.data.user;
        
        closeModal('registerModal');
        updateUIForUser();
        loadDashboard();
        initializeSocket();
        showNotification('Registration successful!', 'success');
    } catch (error) {
        document.getElementById('registerError').textContent = error.message;
    }
}

function logout() {
    token = null;
    currentUser = null;
    localStorage.removeItem('token');
    if (socket) {
        socket.disconnect();
    }
    updateUIForUser();
    showSection('home');
    loadKitchens();
    showNotification('Logged out successfully', 'info');
}

async function loadProfile() {
    if (!token) return;
    
    try {
        const result = await apiRequest('/auth/profile');
        currentUser = result.data;
        updateUIForUser();
    } catch (error) {
        console.error('Failed to load profile:', error);
        logout();
    }
}

function updateUIForUser() {
    const loginBtn = document.getElementById('loginBtn');
    const registerBtn = document.getElementById('registerBtn');
    const userMenu = document.getElementById('userMenu');
    const userName = document.getElementById('userName');
    const bookingsLink = document.getElementById('bookingsLink');
    const adminLink = document.getElementById('adminLink');
    const addKitchenBtn = document.getElementById('addKitchenBtn');

    if (currentUser) {
        loginBtn.style.display = 'none';
        registerBtn.style.display = 'none';
        userMenu.style.display = 'flex';
        userName.textContent = currentUser.name;
        bookingsLink.style.display = 'block';

        if (currentUser.role === 'KITCHEN_OWNER') {
            addKitchenBtn.style.display = 'block';
        }

        if (currentUser.role === 'ADMIN') {
            adminLink.style.display = 'block';
        }
    } else {
        loginBtn.style.display = 'block';
        registerBtn.style.display = 'block';
        userMenu.style.display = 'none';
        bookingsLink.style.display = 'none';
        adminLink.style.display = 'none';
        addKitchenBtn.style.display = 'none';
    }
}

// Kitchen Functions
async function loadKitchens() {
    const grid = document.getElementById('kitchensGrid');
    grid.innerHTML = '<div class="loading">Loading kitchens...</div>';
    
    try {
        console.log('Fetching kitchens from:', `${API_URL}/kitchens`);
        const result = await apiRequest('/kitchens');
        console.log('Kitchens loaded:', result);
        const kitchens = result.data;
        
        if (kitchens.length === 0) {
            grid.innerHTML = '<div class="empty-state"><h3>No kitchens available</h3><p>Check back later!</p></div>';
            return;
        }

        grid.innerHTML = kitchens.map(kitchen => `
            <div class="kitchen-card">
                <div class="kitchen-header">
                    <div class="kitchen-name">${kitchen.name}</div>
                    <span class="kitchen-badge ${kitchen.is_verified ? 'badge-verified' : 'badge-pending'}">
                        ${kitchen.is_verified ? '✓ Verified' : '⏳ Pending'}
                    </span>
                </div>
                <div class="kitchen-location">📍 ${kitchen.location}</div>
                <div class="kitchen-description">${kitchen.description}</div>
                <div class="kitchen-info">
                    <div class="info-item">
                        <div class="info-label">Hourly Rate</div>
                        <div class="info-value">$${kitchen.hourly_rate}</div>
                    </div>
                    <div class="info-item">
                        <div class="info-label">Available</div>
                        <div class="info-value">${formatTime(kitchen.available_from)} - ${formatTime(kitchen.available_to)}</div>
                    </div>
                </div>
                <div class="kitchen-actions">
                    ${currentUser && currentUser.role === 'CHEF' && kitchen.is_verified ? 
                        `<button class="btn btn-primary btn-block" onclick="openBookingModal('${kitchen.id}', '${kitchen.name}', ${kitchen.hourly_rate})">Book Now</button>` :
                        currentUser && currentUser.id === kitchen.owner_id ?
                        `<button class="btn btn-outline btn-sm" onclick="editKitchen('${kitchen.id}')">Edit</button>
                         <button class="btn btn-danger btn-sm" onclick="deleteKitchen('${kitchen.id}')">Delete</button>` :
                        kitchen.is_verified ? 
                        `<button class="btn btn-outline btn-block" onclick="showNotification('Please login as a chef to book', 'warning')">Book Now</button>` :
                        `<button class="btn btn-outline btn-block" disabled>Awaiting Verification</button>`
                    }
                </div>
            </div>
        `).join('');
    } catch (error) {
        console.error('Failed to load kitchens:', error);
        grid.innerHTML = `<div class="empty-state">
            <h3>Failed to load kitchens</h3>
            <p>${error.message}</p>
            <button class="btn btn-primary" onclick="loadKitchens()">Retry</button>
        </div>`;
    }
}

async function addKitchen(kitchenData) {
    try {
        await apiRequest('/kitchens', 'POST', kitchenData);
        closeModal('addKitchenModal');
        loadKitchens();
        showNotification('Kitchen added successfully! Awaiting admin verification.', 'success');
        document.getElementById('addKitchenForm').reset();
    } catch (error) {
        document.getElementById('kitchenError').textContent = error.message;
    }
}

async function deleteKitchen(id) {
    if (!confirm('Are you sure you want to delete this kitchen?')) return;
    
    try {
        await apiRequest(`/kitchens/${id}`, 'DELETE');
        loadKitchens();
        showNotification('Kitchen deleted successfully', 'success');
    } catch (error) {
        showNotification('Failed to delete kitchen: ' + error.message, 'error');
    }
}

async function editKitchen(kitchenId) {
    try {
        // Fetch kitchen details
        const result = await apiRequest(`/kitchens/${kitchenId}`);
        const kitchen = result.data;
        
        // Populate form
        document.getElementById('editKitchenId').value = kitchen.id;
        document.getElementById('editKitchenName').value = kitchen.name;
        document.getElementById('editKitchenLocation').value = kitchen.location;
        document.getElementById('editKitchenDescription').value = kitchen.description;
        document.getElementById('editKitchenRate').value = kitchen.hourly_rate;
        document.getElementById('editKitchenFrom').value = kitchen.available_from;
        document.getElementById('editKitchenTo').value = kitchen.available_to;
        
        // Show modal
        document.getElementById('editKitchenModal').style.display = 'block';
    } catch (error) {
        showNotification('Failed to load kitchen details: ' + error.message, 'error');
    }
}

function closeEditKitchenModal() {
    document.getElementById('editKitchenModal').style.display = 'none';
    document.getElementById('editKitchenForm').reset();
}

async function submitEditKitchen(e) {
    e.preventDefault();
    
    const kitchenId = document.getElementById('editKitchenId').value;
    
    // Get time values and ensure they're in HH:MM format (remove seconds if present)
    let availableFrom = document.getElementById('editKitchenFrom').value;
    let availableTo = document.getElementById('editKitchenTo').value;
    
    // Remove seconds if present (HH:MM:SS -> HH:MM)
    if (availableFrom && availableFrom.split(':').length > 2) {
        availableFrom = availableFrom.split(':').slice(0, 2).join(':');
    }
    if (availableTo && availableTo.split(':').length > 2) {
        availableTo = availableTo.split(':').slice(0, 2).join(':');
    }
    
    const data = {
        name: document.getElementById('editKitchenName').value,
        location: document.getElementById('editKitchenLocation').value,
        description: document.getElementById('editKitchenDescription').value,
        hourlyRate: parseFloat(document.getElementById('editKitchenRate').value),
        availableFrom: availableFrom,
        availableTo: availableTo,
    };
    
    console.log('Submitting kitchen update:', data);
    
    try {
        await apiRequest(`/kitchens/${kitchenId}`, 'PUT', data);
        closeEditKitchenModal();
        loadKitchens();
        showNotification('Kitchen updated successfully!', 'success');
    } catch (error) {
        console.error('Edit kitchen error:', error);
        showNotification('Failed to update kitchen: ' + error.message, 'error');
    }
}

// Booking Functions
function openBookingModal(kitchenId, kitchenName, hourlyRate) {
    document.getElementById('bookingKitchenId').value = kitchenId;
    document.getElementById('bookingKitchenInfo').innerHTML = `
        <div style="background: var(--light-color); padding: 1rem; border-radius: 5px; margin-bottom: 1rem;">
            <strong>${kitchenName}</strong><br>
            <span style="color: var(--primary-color);">$${hourlyRate}/hour</span>
        </div>
    `;
    
    // Set minimum datetime to now
    const now = new Date();
    now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
    document.getElementById('bookingStart').min = now.toISOString().slice(0, 16);
    
    // Add event listeners to calculate price
    const startInput = document.getElementById('bookingStart');
    const endInput = document.getElementById('bookingEnd');
    
    startInput.oninput = endInput.oninput = () => {
        if (startInput.value && endInput.value) {
            const duration = calculateDuration(startInput.value, endInput.value);
            const price = (duration * hourlyRate).toFixed(2);
            
            document.getElementById('bookingSummary').style.display = 'block';
            document.getElementById('bookingDuration').textContent = duration;
            document.getElementById('bookingPrice').textContent = price;
        }
    };
    
    openModal('bookKitchenModal');
}

async function createBooking(bookingData) {
    try {
        await apiRequest('/bookings', 'POST', bookingData);
        closeModal('bookKitchenModal');
        showNotification('Booking request sent! Awaiting owner approval.', 'success');
        document.getElementById('bookKitchenForm').reset();
        loadMyBookings();
    } catch (error) {
        document.getElementById('bookingError').textContent = error.message;
    }
}

async function loadMyBookings() {
    if (!currentUser) return;
    
    try {
        const result = await apiRequest('/bookings/my');
        const bookings = result.data;
        
        const list = document.getElementById('bookingsList');
        
        if (bookings.length === 0) {
            list.innerHTML = '<div class="empty-state"><h3>No bookings yet</h3><p>Start booking kitchens!</p></div>';
            return;
        }

        list.innerHTML = bookings.map(booking => `
            <div class="booking-card">
                <div class="booking-header">
                    <h3>${booking.kitchen_name || 'Kitchen'}</h3>
                    <span class="booking-status status-${booking.status.toLowerCase()}">${booking.status}</span>
                </div>
                <div class="booking-details">
                    <div class="booking-detail">
                        <span class="detail-label">Start Time</span>
                        <span class="detail-value">${formatDate(booking.start_time)}</span>
                    </div>
                    <div class="booking-detail">
                        <span class="detail-label">End Time</span>
                        <span class="detail-value">${formatDate(booking.end_time)}</span>
                    </div>
                    <div class="booking-detail">
                        <span class="detail-label">Total Price</span>
                        <span class="detail-value">$${booking.total_price}</span>
                    </div>
                    <div class="booking-detail">
                        <span class="detail-label">${currentUser.role === 'CHEF' ? 'Kitchen Owner' : 'Chef'}</span>
                        <span class="detail-value">${currentUser.role === 'CHEF' ? (booking.owner_name || 'N/A') : (booking.chef_name || 'N/A')}</span>
                    </div>
                </div>
                <div class="booking-actions">
                    ${currentUser.role === 'KITCHEN_OWNER' && booking.status === 'PENDING' ? `
                        <button class="btn btn-success btn-sm" onclick="updateBookingStatus('${booking.id}', 'APPROVED')">Approve</button>
                        <button class="btn btn-danger btn-sm" onclick="updateBookingStatus('${booking.id}', 'REJECTED')">Reject</button>
                    ` : ''}
                    ${currentUser.role === 'CHEF' && booking.status === 'PENDING' ? `
                        <button class="btn btn-danger btn-sm" onclick="updateBookingStatus('${booking.id}', 'CANCELLED')">Cancel</button>
                    ` : ''}
                </div>
            </div>
        `).join('');
    } catch (error) {
        document.getElementById('bookingsList').innerHTML = 
            '<div class="empty-state"><h3>Failed to load bookings</h3></div>';
    }
}

async function updateBookingStatus(bookingId, status) {
    try {
        await apiRequest(`/bookings/${bookingId}/status`, 'PATCH', { status });
        loadMyBookings();
        showNotification(`Booking ${status.toLowerCase()} successfully`, 'success');
    } catch (error) {
        showNotification('Failed to update booking: ' + error.message, 'error');
    }
}

// Admin Functions
async function loadAdminData() {
    if (!currentUser || currentUser.role !== 'ADMIN') return;
    
    loadAdminKitchens();
    loadAdminBookings();
    loadAdminUsers();
    loadStatistics();
}

async function loadAdminKitchens() {
    try {
        const result = await apiRequest('/admin/kitchens');
        const kitchens = result.data;
        
        const list = document.getElementById('adminKitchensList');
        list.innerHTML = kitchens.map(kitchen => `
            <div class="admin-card">
                <div style="display: flex; justify-content: space-between; align-items: start;">
                    <div>
                        <h3>${kitchen.name}</h3>
                        <p>📍 ${kitchen.location}</p>
                        <p>👤 Owner: ${kitchen.owner_name}</p>
                        <p>💰 $${kitchen.hourly_rate}/hour</p>
                    </div>
                    <div style="text-align: right;">
                        <span class="kitchen-badge ${kitchen.is_verified ? 'badge-verified' : 'badge-pending'}">
                            ${kitchen.is_verified ? 'Verified' : 'Pending'}
                        </span>
                        <div style="margin-top: 1rem;">
                            ${!kitchen.is_verified ? `
                                <button class="btn btn-success btn-sm" onclick="verifyKitchen('${kitchen.id}', true)">Verify</button>
                                <button class="btn btn-danger btn-sm" onclick="verifyKitchen('${kitchen.id}', false)">Reject</button>
                            ` : ''}
                        </div>
                    </div>
                </div>
            </div>
        `).join('');
    } catch (error) {
        console.error('Failed to load admin kitchens:', error);
    }
}

async function loadAdminBookings() {
    try {
        const result = await apiRequest('/admin/bookings');
        const bookings = result.data;
        
        const list = document.getElementById('adminBookingsList');
        list.innerHTML = bookings.map(booking => `
            <div class="admin-card">
                <div style="display: flex; justify-content: space-between;">
                    <div>
                        <h4>🍳 ${booking.kitchen_name}</h4>
                        <p>👨‍🍳 Chef: ${booking.chef_name}</p>
                        <p>👤 Owner: ${booking.owner_name}</p>
                        <p>📅 ${formatDate(booking.start_time)} → ${formatDate(booking.end_time)}</p>
                        <p>💰 $${booking.total_price}</p>
                    </div>
                    <span class="booking-status status-${booking.status.toLowerCase()}">${booking.status}</span>
                </div>
            </div>
        `).join('');
    } catch (error) {
        console.error('Failed to load admin bookings:', error);
    }
}

async function loadAdminUsers() {
    try {
        const result = await apiRequest('/admin/users');
        const users = result.data;
        
        const list = document.getElementById('adminUsersList');
        list.innerHTML = users.map(user => `
            <div class="admin-card">
                <div style="display: flex; justify-content: space-between; align-items: center;">
                    <div>
                        <h4>${user.name}</h4>
                        <p>📧 ${user.email}</p>
                        <p>🎭 ${user.role}</p>
                    </div>
                    <div>
                        <span class="kitchen-badge ${user.is_suspended ? 'badge-pending' : 'badge-verified'}">
                            ${user.is_suspended ? 'Suspended' : 'Active'}
                        </span>
                        <button class="btn ${user.is_suspended ? 'btn-success' : 'btn-danger'} btn-sm" 
                                onclick="suspendUser('${user.id}', ${!user.is_suspended})" 
                                style="margin-left: 1rem;">
                            ${user.is_suspended ? 'Unsuspend' : 'Suspend'}
                        </button>
                    </div>
                </div>
            </div>
        `).join('');
    } catch (error) {
        console.error('Failed to load admin users:', error);
    }
}

async function verifyKitchen(kitchenId, isVerified) {
    try {
        await apiRequest(`/admin/kitchens/${kitchenId}/verify`, 'PATCH', { isVerified });
        loadAdminKitchens();
        loadKitchens();
        showNotification(`Kitchen ${isVerified ? 'verified' : 'rejected'} successfully`, 'success');
    } catch (error) {
        showNotification('Failed to update kitchen: ' + error.message, 'error');
    }
}

async function suspendUser(userId, suspend) {
    try {
        await apiRequest(`/admin/users/${userId}/suspend`, 'PATCH', { isSuspended: suspend });
        loadAdminUsers();
        showNotification(`User ${suspend ? 'suspended' : 'unsuspended'} successfully`, 'success');
    } catch (error) {
        showNotification('Failed to update user: ' + error.message, 'error');
    }
}

async function loadStatistics() {
    try {
        const result = await apiRequest('/statistics');
        const stats = result.data;
        
        document.getElementById('totalKitchens').textContent = stats.totalKitchens || 0;
        document.getElementById('totalBookings').textContent = stats.totalBookings || 0;
        document.getElementById('totalUsers').textContent = stats.totalUsers || 0;
    } catch (error) {
        console.error('Failed to load statistics:', error);
    }
}

// Dashboard
async function loadDashboard() {
    loadKitchens();
    if (currentUser) {
        loadMyBookings();
        if (currentUser.role === 'ADMIN') {
            loadAdminData();
        }
    }
}

// Event Listeners
document.addEventListener('DOMContentLoaded', () => {
    // Check if user is logged in
    if (token) {
        loadProfile();
        initializeSocket();
    }
    
    // Load initial data
    loadKitchens();
    loadStatistics();

    // Navigation links
    document.querySelectorAll('.nav-link').forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            const section = link.getAttribute('href').substring(1);
            showSection(section);
            
            if (section === 'bookings') {
                loadMyBookings();
            } else if (section === 'admin') {
                loadAdminData();
            }
        });
    });

    // Auth buttons
    document.getElementById('loginBtn').addEventListener('click', () => {
        openModal('loginModal');
    });

    document.getElementById('registerBtn').addEventListener('click', () => {
        openModal('registerModal');
    });

    document.getElementById('logoutBtn').addEventListener('click', logout);

    // Login form
    document.getElementById('loginForm').addEventListener('submit', (e) => {
        e.preventDefault();
        const email = document.getElementById('loginEmail').value;
        const password = document.getElementById('loginPassword').value;
        login(email, password);
    });

    // Register form
    document.getElementById('registerForm').addEventListener('submit', (e) => {
        e.preventDefault();
        const name = document.getElementById('regName').value;
        const email = document.getElementById('regEmail').value;
        const password = document.getElementById('regPassword').value;
        const role = document.getElementById('regRole').value;
        register(name, email, password, role);
    });

    // Add kitchen button
    document.getElementById('addKitchenBtn').addEventListener('click', () => {
        openModal('addKitchenModal');
    });

    // Add kitchen form
    document.getElementById('addKitchenForm').addEventListener('submit', (e) => {
        e.preventDefault();
        
        // Get time values and ensure they're in HH:MM format (remove seconds if present)
        let availableFrom = document.getElementById('kitchenFrom').value;
        let availableTo = document.getElementById('kitchenTo').value;
        
        // Remove seconds if present (HH:MM:SS -> HH:MM)
        if (availableFrom && availableFrom.split(':').length > 2) {
            availableFrom = availableFrom.split(':').slice(0, 2).join(':');
        }
        if (availableTo && availableTo.split(':').length > 2) {
            availableTo = availableTo.split(':').slice(0, 2).join(':');
        }
        
        const kitchenData = {
            name: document.getElementById('kitchenName').value,
            location: document.getElementById('kitchenLocation').value,
            description: document.getElementById('kitchenDescription').value,
            hourlyRate: parseFloat(document.getElementById('kitchenRate').value),
            availableFrom: availableFrom,
            availableTo: availableTo
        };
        addKitchen(kitchenData);
    });

    // Book kitchen form
    document.getElementById('bookKitchenForm').addEventListener('submit', (e) => {
        e.preventDefault();
        const bookingData = {
            kitchenId: document.getElementById('bookingKitchenId').value,
            startTime: new Date(document.getElementById('bookingStart').value).toISOString(),
            endTime: new Date(document.getElementById('bookingEnd').value).toISOString()
        };
        createBooking(bookingData);
    });

    // Admin tabs
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
            document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
            
            btn.classList.add('active');
            document.getElementById(btn.dataset.tab).classList.add('active');
        });
    });

    // Close modals
    document.querySelectorAll('.close').forEach(closeBtn => {
        closeBtn.addEventListener('click', () => {
            closeBtn.closest('.modal').style.display = 'none';
        });
    });

    // Close modal on outside click
    window.addEventListener('click', (e) => {
        if (e.target.classList.contains('modal')) {
            e.target.style.display = 'none';
        }
    });
});
