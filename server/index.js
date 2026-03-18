// data/users.json example shape: []
const fs = require('fs').promises;
const path = require('path');
const {Worker, isMainThread, threadId} = require('worker_threads');

// console logs to show that the main thread is running and to identify it
console.log('[main]', {isMainThread, threadId});

const DATA_FILE_PATH = path.resolve(__dirname, 'data/users.json');
const WORKER_PATH = path.resolve(__dirname, 'hashWorker.js');

const worker = new Worker(WORKER_PATH);

const pendingRequests = new Map();

worker.on('message', ({id, result, error}) => {
    const request = pendingRequests.get(id);
    if (request) {
        pendingRequests.delete(id);
        if (error) {
            request.reject(new Error(error));
        } else {
            request.resolve(result);
        }
    }
});

worker.on('error', (err) => {
    console.error('Worker error:', err);
    // clean up pending requests?
});


function normalizeName(s) {
    return String(s ?? '').trim().toLowerCase();
}

function runStartWorkerTask(message) {
    return new Promise((resolve, reject) => {
        const id = Date.now() + Math.random().toString(36).substr(2, 9);
        pendingRequests.set(id, {resolve, reject});
        worker.postMessage({id, ...message});
    });
}

function hashPassword(password) {
    return runStartWorkerTask({type: 'hash', password});
}

function verifyPassword(password, storedHash) {
    return runStartWorkerTask({type: 'verify', password, storedHash});
}

/**
 * Registers a user if userName is not taken.
 * Returns a consistent result object and never leaves the file half‑written.
 */
async function registerUser(content) {
    // 1) Validate input
    if (!content || !content.userName || !content.password) {
        return {ok: false, message: 'userName and password are required'};
    }

    const passwordHash = await hashPassword(content.password);

    const userToAdd = {
        userName: String(content.userName).trim(),
        passwordHash,
        createdAt: new Date().toISOString()
    };

    // 2) Read users (treat missing file as empty array)
    let users = [];
    try {
        const data = await fs.readFile(DATA_FILE_PATH, 'utf8');
        try {
            users = JSON.parse(data);
            if (!Array.isArray(users)) users = [];
        } catch {
            // corrupted JSON → safest to bail out
            return {ok: false, message: 'User store is corrupted (invalid JSON)'};
        }
    } catch (err) {
        if (err.code !== 'ENOENT') {
            return {ok: false, message: 'Failed to read user store'};
        }
        // ENOENT: file does not exist yet → start fresh
        users = [];
    }

    // 3) Uniqueness check
    const wanted = normalizeName(userToAdd.userName);
    const isTaken = users.some(u => normalizeName(u.userName) === wanted);
    if (isTaken) {
        return {ok: false, message: 'User already exists'};
    }

    // 4) Add & atomically write
    users.push(userToAdd);
    const json = JSON.stringify(users, null, 2);

    const tmpPath = `${DATA_FILE_PATH}.tmp`;
    try {
        await fs.mkdir(path.dirname(DATA_FILE_PATH), {recursive: true});
        await fs.writeFile(tmpPath, json, 'utf8'); // write complete content
        await fs.rename(tmpPath, DATA_FILE_PATH);  // atomic replace on most OSes
    } catch (err) {
        // Cleanup temp file if something went wrong
        try {
            await fs.rm(tmpPath);
        } catch {
        }
        return {ok: false, message: 'Failed to update user store'};
    }

    return {ok: true, message: 'Registration completed', userName: userToAdd.userName};
}

async function loginUser(content) {
    if (!content || !content.userName || !content.password) {
        return {ok: false, message: 'userName and password are required'};
    }

    let users = [];
    try {
        const data = await fs.readFile(DATA_FILE_PATH, 'utf8');
        users = JSON.parse(data);
    } catch (err) {
        return {ok: false, message: 'Invalid credentials'};
    }

    const wanted = normalizeName(content.userName);
    const user = users.find(u => normalizeName(u.userName) === wanted);

    if (!user || !(await verifyPassword(content.password, user.passwordHash))) {
        return {ok: false, message: 'Invalid credentials'};
    }

    return {ok: true, message: 'Login successful'};
}

async function removeUser(content) {
    if (!content || !content.userName || !content.password) {
        return {ok: false, message: 'userName and password are required'};
    }

    let users = [];
    try {
        const data = await fs.readFile(DATA_FILE_PATH, 'utf8');
        users = JSON.parse(data);
    } catch (err) {
        return {ok: false, message: 'Failed to read user store'};
    }

    const wanted = normalizeName(content.userName);
    const userIndex = users.findIndex(u => normalizeName(u.userName) === wanted);

    if (userIndex === -1) {
        return {ok: false, message: 'User not found'};
    }

    const user = users[userIndex];
    if (!(await verifyPassword(content.password, user.passwordHash))) {
        return {ok: false, message: 'Invalid credentials'};
    }

    users.splice(userIndex, 1);

    const json = JSON.stringify(users, null, 2);
    const tmpPath = `${DATA_FILE_PATH}.tmp`;
    try {
        await fs.writeFile(tmpPath, json, 'utf8');
        await fs.rename(tmpPath, DATA_FILE_PATH);
    } catch (err) {
        try {
            await fs.rm(tmpPath);
        } catch {
        }
        return {ok: false, message: 'Failed to update user store'};
    }

    return {ok: true, message: 'User removed'};
}

async function changePassword(content) {
    if (!content || !content.userName || !content.oldPassword || !content.newPassword) {
        return {ok: false, message: 'userName, oldPassword, and newPassword are required'};
    }

    let users = [];
    try {
        const data = await fs.readFile(DATA_FILE_PATH, 'utf8');
        users = JSON.parse(data);
    } catch (err) {
        return {ok: false, message: 'Failed to read user store'};
    }

    const wanted = normalizeName(content.userName);
    const user = users.find(u => normalizeName(u.userName) === wanted);

    if (!user || !(await verifyPassword(content.oldPassword, user.passwordHash))) {
        return {ok: false, message: 'Invalid credentials'};
    }

    user.passwordHash = await hashPassword(content.newPassword);

    const json = JSON.stringify(users, null, 2);
    const tmpPath = `${DATA_FILE_PATH}.tmp`;
    try {
        await fs.writeFile(tmpPath, json, 'utf8');
        await fs.rename(tmpPath, DATA_FILE_PATH);
    } catch (err) {
        try {
            await fs.rm(tmpPath);
        } catch {
        }
        return {ok: false, message: 'Failed to update user store'};
    }

    return {ok: true, message: 'Password changed'};
}

module.exports = {
    registerUser,
    loginUser,
    removeUser,
    changePassword
};

