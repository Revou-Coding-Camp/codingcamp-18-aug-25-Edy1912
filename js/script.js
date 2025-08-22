// ===== GLOBAL VARIABLES =====
let tasks = [];
let currentFilter = 'all';

// ===== DOM ELEMENTS =====
const todoForm = document.getElementById('todoForm');
const taskInput = document.getElementById('taskInput');
const dateInput = document.getElementById('dateInput');
const tasksList = document.getElementById('tasksList');
const emptyState = document.getElementById('emptyState');
const messageDiv = document.getElementById('message');

// ===== EVENT LISTENERS =====
document.addEventListener('DOMContentLoaded', function() {
    loadTasks();
    setMinDate();
});

todoForm.addEventListener('submit', handleFormSubmit);

// ===== UTILITY FUNCTIONS =====
function setMinDate() {
    const today = new Date().toISOString().split('T')[0];
    dateInput.min = today;
    dateInput.value = today;
}

function showMessage(text, type) {
    messageDiv.textContent = text;
    messageDiv.className = `message ${type}`;
    
    setTimeout(() => {
        messageDiv.className = 'message hidden';
    }, 3000);
}

function formatDate(dateString) {
    const date = new Date(dateString);
    const today = new Date();
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    
    // Reset time to compare dates only
    today.setHours(0, 0, 0, 0);
    tomorrow.setHours(0, 0, 0, 0);
    date.setHours(0, 0, 0, 0);
    
    if (date.getTime() === today.getTime()) {
        return 'Hari Ini';
    } else if (date.getTime() === tomorrow.getTime()) {
        return 'Besok';
    } else {
        return date.toLocaleDateString('id-ID', {
            day: 'numeric',
            month: 'long',
            year: 'numeric'
        });
    }
}

function getDateClass(dateString) {
    const date = new Date(dateString);
    const today = new Date();
    
    // Reset time to compare dates only
    today.setHours(0, 0, 0, 0);
    date.setHours(0, 0, 0, 0);
    
    if (date.getTime() === today.getTime()) {
        return 'today';
    } else if (date.getTime() < today.getTime()) {
        return 'overdue';
    }
    return '';
}

function generateId() {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
}

// ===== FORM HANDLING =====
function handleFormSubmit(e) {
    e.preventDefault();
    
    const taskName = taskInput.value.trim();
    const taskDate = dateInput.value;
    
    // Validation
    if (!taskName) {
        showMessage('Nama tugas tidak boleh kosong!', 'error');
        taskInput.focus();
        return;
    }
    
    if (!taskDate) {
        showMessage('Tanggal deadline harus dipilih!', 'error');
        dateInput.focus();
        return;
    }
    
    // Check if date is in the past
    const selectedDate = new Date(taskDate);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    selectedDate.setHours(0, 0, 0, 0);
    
    if (selectedDate.getTime() < today.getTime()) {
        showMessage('Tanggal deadline tidak boleh di masa lalu!', 'error');
        dateInput.focus();
        return;
    }
    
    // Add new task
    const newTask = {
        id: generateId(),
        name: taskName,
        date: taskDate,
        completed: false,
        createdAt: new Date().toISOString()
    };
    
    tasks.push(newTask);
    saveTasks();
    displayTasks();
    
    // Reset form
    taskInput.value = '';
    setMinDate();
    
    showMessage('Tugas berhasil ditambahkan!', 'success');
    taskInput.focus();
}

// ===== TASK MANAGEMENT =====
function deleteTask(taskId) {
    if (confirm('Apakah Anda yakin ingin menghapus tugas ini?')) {
        tasks = tasks.filter(task => task.id !== taskId);
        saveTasks();
        displayTasks();
        showMessage('Tugas berhasil dihapus!', 'success');
    }
}

function toggleTaskCompletion(taskId) {
    const task = tasks.find(task => task.id === taskId);
    if (task) {
        task.completed = !task.completed;
        saveTasks();
        displayTasks();
        
        const status = task.completed ? 'selesai' : 'belum selesai';
        showMessage(`Tugas ditandai sebagai ${status}!`, 'success');
    }
}

// ===== LOCAL STORAGE =====
function saveTasks() {
    try {
        localStorage.setItem('todoTasks', JSON.stringify(tasks));
    } catch (error) {
        console.error('Error saving tasks:', error);
        showMessage('Gagal menyimpan tugas!', 'error');
    }
}

function loadTasks() {
    try {
        const storedTasks = localStorage.getItem('todoTasks');
        if (storedTasks) {
            tasks = JSON.parse(storedTasks);
        }
        displayTasks();
    } catch (error) {
        console.error('Error loading tasks:', error);
        tasks = [];
        displayTasks();
    }
}

// ===== FILTERING =====
function filterTasks(filterType) {
    currentFilter = filterType;
    
    // Update active filter button
    const filterButtons = document.querySelectorAll('.btn-filter');
    filterButtons.forEach(btn => btn.classList.remove('active'));
    event.target.classList.add('active');
    
    displayTasks();
}

function getFilteredTasks() {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    switch (currentFilter) {
        case 'completed':
            return tasks.filter(task => task.completed);
        
        case 'pending':
            return tasks.filter(task => !task.completed);
        
        case 'today':
            return tasks.filter(task => {
                const taskDate = new Date(task.date);
                taskDate.setHours(0, 0, 0, 0);
                return taskDate.getTime() === today.getTime();
            });
        
        case 'all':
        default:
            return tasks;
    }
}

// ===== DISPLAY FUNCTIONS =====
function displayTasks() {
    const filteredTasks = getFilteredTasks();
    
    if (filteredTasks.length === 0) {
        tasksList.innerHTML = '';
        emptyState.classList.remove('hidden');
        
        // Update empty message based on filter
        const emptyMessages = {
            'all': '📋 Belum ada tugas. Tambahkan tugas pertama Anda!',
            'completed': '✅ Belum ada tugas yang selesai.',
            'pending': '⏳ Tidak ada tugas yang pending.',
            'today': '📅 Tidak ada tugas untuk hari ini.'
        };
        
        emptyState.querySelector('p').textContent = emptyMessages[currentFilter] || emptyMessages['all'];
        return;
    }
    
    emptyState.classList.add('hidden');
    
    // Sort tasks: pending first, then by date
    filteredTasks.sort((a, b) => {
        if (a.completed !== b.completed) {
            return a.completed - b.completed; // false (0) comes before true (1)
        }
        return new Date(a.date) - new Date(b.date);
    });
    
    tasksList.innerHTML = filteredTasks.map(createTaskHTML).join('');
}

function createTaskHTML(task) {
    const dateClass = getDateClass(task.date);
    const formattedDate = formatDate(task.date);
    
    return `
        <div class="task-item ${task.completed ? 'completed' : ''}">
            <div class="task-header">
                <div class="task-title ${task.completed ? 'completed' : ''}">${task.name}</div>
                <div class="task-date ${dateClass}">${formattedDate}</div>
            </div>
            <div class="task-actions">
                <button class="btn-complete ${task.completed ? 'completed' : ''}" 
                        onclick="toggleTaskCompletion('${task.id}')">
                    ${task.completed ? '↩️ Batal Selesai' : '✅ Selesai'}
                </button>
                <button class="btn-delete" onclick="deleteTask('${task.id}')">
                    🗑️ Hapus
                </button>
            </div>
        </div>
    `;
}

// ===== KEYBOARD SHORTCUTS =====
document.addEventListener('keydown', function(e) {
    // Enter key to focus on task input
    if (e.key === 'Enter' && document.activeElement.tagName !== 'INPUT' && document.activeElement.tagName !== 'BUTTON') {
        taskInput.focus();
    }
    
    // Escape key to clear focus
    if (e.key === 'Escape') {
        document.activeElement.blur();
    }
});

// ===== INITIALIZE APP =====
console.log('📝 Simple To-Do List App initialized!');
console.log('Tip: Press Enter to quickly add a new task!');