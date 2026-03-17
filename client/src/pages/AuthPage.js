import React, { useState } from 'react';
import './AuthPage.css';

function AuthPage() {
    const [userName, setUserName] = useState('');
    const [password, setPassword] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [message, setMessage] = useState('');
    const [isSuccess, setIsSuccess] = useState(false);

    console.log('AuthPage render');

    const handleRegister = async () => {
        const response = await fetch('/register', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ userName, password }),
        });
        const data = await response.json();
        setMessage(data.message);
        setIsSuccess(response.ok);
    };

    const handleLogin = async () => {
        const response = await fetch('/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ userName, password }),
        });
        const data = await response.json();
        setMessage(data.message);
        setIsSuccess(response.ok);
    };

    const handleRemove = async () => {
        const response = await fetch('/user', {
            method: 'DELETE',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ userName, password }),
        });
        const data = await response.json();
        setMessage(data.message);
        setIsSuccess(response.ok);
    };

    const handleChangePassword = async () => {
        const response = await fetch('/password', {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ userName, oldPassword: password, newPassword }),
        });
        const data = await response.json();
        setMessage(data.message);
        setIsSuccess(response.ok);
    };

    return (
        <div className="auth-container">
            <div className="auth-box">
                <h1>Authentication</h1>
                <div className="form-group">
                    <input
                        className="input-field"
                        type="text"
                        placeholder="Username"
                        value={userName}
                        onChange={(e) => setUserName(e.target.value)}
                    />
                    <input
                        className="input-field"
                        type="password"
                        placeholder="Password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                    />
                    <div className="button-group">
                        <button className="auth-btn" onClick={handleLogin}>Login</button>
                        <button className="auth-btn secondary" onClick={handleRegister}>Create Account</button>
                    </div>
                </div>

                <div className="change-password-section">
                    <div className="form-group">
                        <input
                            className="input-field"
                            type="password"
                            placeholder="New Password (for change)"
                            value={newPassword}
                            onChange={(e) => setNewPassword(e.target.value)}
                        />
                        <button className="auth-btn secondary" onClick={handleChangePassword}>Change Password</button>
                    </div>
                </div>

                <div className="button-group">
                    <button className="auth-btn danger" onClick={handleRemove}>Remove Account</button>
                </div>

                {message && <div className={`message ${isSuccess ? 'success' : 'error'}`}>{message}</div>}
            </div>
        </div>
    );
}

export default AuthPage;
