const sqlite3 = require('sqlite3').verbose();
const path = require('path');

class Database {
    constructor() {
        this.db = new sqlite3.Database('./todopro.db', (err) => {
            if (err) {
                console.error('Error opening database:', err);
            } else {
                console.log('Connected to SQLite database');
                this.init();
            }
        });
    }

    async init() {
        try {
            // Create tables first
            await this.createTables();
            // Then insert sample data
            await this.insertSampleData();
        } catch (error) {
            console.error('Error during initialization:', error);
        }
    }

    createTables() {
        return new Promise((resolve, reject) => {
            const queries = [
                `CREATE TABLE IF NOT EXISTS users (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    username TEXT UNIQUE NOT NULL,
                    email TEXT UNIQUE NOT NULL,
                    password_hash TEXT NOT NULL,
                    full_name TEXT NOT NULL,
                    bio TEXT,
                    profile_picture TEXT,
                    notification_preferences TEXT DEFAULT '{"email": true, "reminders": true, "weekly_reports": false}',
                    theme_preference TEXT DEFAULT 'light',
                    items_per_page INTEGER DEFAULT 10,
                    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
                )`,

                `CREATE TABLE IF NOT EXISTS categories (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    name TEXT NOT NULL,
                    color TEXT DEFAULT '#17a2b8',
                    description TEXT,
                    user_id INTEGER,
                    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
                    UNIQUE(name, user_id)
                )`,

                `CREATE TABLE IF NOT EXISTS tasks (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    task_name TEXT NOT NULL,
                    description TEXT,
                    status TEXT DEFAULT 'Todo' CHECK(status IN ('Todo', 'In Progress', 'Complete')),
                    priority TEXT DEFAULT 'Medium' CHECK(priority IN ('Low', 'Medium', 'High')),
                    due_date DATE,
                    category_id INTEGER,
                    user_id INTEGER NOT NULL,
                    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                    FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE SET NULL,
                    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
                )`,

                `CREATE TABLE IF NOT EXISTS activities (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    user_id INTEGER NOT NULL,
                    activity_type TEXT CHECK(activity_type IN (
                        'task_created', 'task_updated', 'task_deleted', 'task_completed',
                        'category_created', 'category_updated', 'category_deleted', 'user_updated'
                    )),
                    description TEXT NOT NULL,
                    related_id INTEGER,
                    ip_address TEXT,
                    user_agent TEXT,
                    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
                )`
            ];

            let completed = 0;
            queries.forEach(query => {
                this.db.run(query, (err) => {
                    if (err) {
                        console.error('Error creating table:', err);
                        reject(err);
                    } else {
                        completed++;
                        if (completed === queries.length) {
                            console.log('All tables created successfully');
                            resolve();
                        }
                    }
                });
            });
        });
    }

    async insertSampleData() {
        try {
            // Check if sample data already exists
            const row = await this.get("SELECT COUNT(*) as count FROM users");
            
            if (row.count === 0) {
                console.log('Inserting sample data...');
                await this.insertUsers();
            } else {
                console.log('Sample data already exists');
            }
        } catch (error) {
            console.error('Error checking sample data:', error);
        }
    }

    async insertUsers() {
        try {
            const result = await this.run(`
                INSERT INTO users (username, email, password_hash, full_name, bio) VALUES 
                ('john_doe', 'john.doe@example.com', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'John Doe', 'Product manager and team lead at Tech Corp')
            `);
            
            console.log('Sample user inserted with ID:', result.id);
            await this.insertCategoriesAndTasks(result.id);
        } catch (error) {
            console.error('Error inserting users:', error);
        }
    }

    async insertCategoriesAndTasks(userId) {
        try {
            // Insert categories
            const categories = [
                ['Work', '#28a745', 'Work-related tasks and projects', userId],
                ['Personal', '#17a2b8', 'Personal tasks and errands', userId],
                ['Health', '#dc3545', 'Health and fitness activities', userId],
                ['Education', '#ffc107', 'Learning and educational tasks', userId],
                ['Finance', '#6f42c1', 'Financial planning and management', userId]
            ];

            for (const category of categories) {
                const result = await this.run(
                    'INSERT INTO categories (name, color, description, user_id) VALUES (?, ?, ?, ?)',
                    category
                );
                console.log('Category inserted with ID:', result.id);
            }

            // Insert tasks
            const tasks = [
                ['Complete project proposal', 'Finish the project proposal document for client review', 'In Progress', 'High', '2024-12-31', 1, userId],
                ['Prepare presentation', 'Create slides for the team meeting', 'Todo', 'Medium', '2024-12-20', 1, userId],
                ['Buy groceries', 'Milk, eggs, bread, and fruits', 'Todo', 'Low', '2024-12-15', 2, userId],
                ['Gym workout', 'Cardio and strength training session', 'Complete', 'Medium', '2024-12-10', 3, userId],
                ['Read book', 'Finish reading the new programming book', 'In Progress', 'Low', '2024-12-25', 4, userId],
                ['Pay electricity bill', 'Monthly utility payment', 'Todo', 'High', '2024-12-18', 5, userId],
                ['Team meeting', 'Weekly team sync meeting', 'Complete', 'Medium', '2024-12-08', 1, userId],
                ['Doctor appointment', 'Annual health checkup', 'Todo', 'High', '2024-12-22', 3, userId]
            ];

            for (const task of tasks) {
                const result = await this.run(
                    'INSERT INTO tasks (task_name, description, status, priority, due_date, category_id, user_id) VALUES (?, ?, ?, ?, ?, ?, ?)',
                    task
                );
                console.log('Task inserted with ID:', result.id);
            }

            // Insert activities
            const activities = [
                [userId, 'task_created', 'Created task "Complete project proposal"', 1],
                [userId, 'task_completed', 'Completed task "Gym workout"', 4],
                [userId, 'task_created', 'Created task "Team meeting"', 7],
                [userId, 'category_created', 'Created category "Work"', 1],
                [userId, 'category_created', 'Created category "Personal"', 2],
                [userId, 'user_updated', 'Updated profile information', userId]
            ];

            for (const activity of activities) {
                await this.run(
                    'INSERT INTO activities (user_id, activity_type, description, related_id) VALUES (?, ?, ?, ?)',
                    activity
                );
            }

            console.log('All sample data inserted successfully');
        } catch (error) {
            console.error('Error inserting categories and tasks:', error);
        }
    }

    // Database operations
    all(sql, params = []) {
        return new Promise((resolve, reject) => {
            this.db.all(sql, params, (err, rows) => {
                if (err) {
                    reject(err);
                } else {
                    resolve(rows);
                }
            });
        });
    }

    get(sql, params = []) {
        return new Promise((resolve, reject) => {
            this.db.get(sql, params, (err, row) => {
                if (err) {
                    reject(err);
                } else {
                    resolve(row);
                }
            });
        });
    }

    run(sql, params = []) {
        return new Promise((resolve, reject) => {
            this.db.run(sql, params, function(err) {
                if (err) {
                    reject(err);
                } else {
                    resolve({ id: this.lastID, changes: this.changes });
                }
            });
        });
    }
}

module.exports = new Database();
