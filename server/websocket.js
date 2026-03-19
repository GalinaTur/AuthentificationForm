const {WebSocketServer} = require('ws');

function setupWebSocket(server) {
    const wss = new WebSocketServer({server});

    function getRandomUsers() {
        return Math.round(Math.random() * 100);
    }

    function broadcast(data) {
        const message = JSON.stringify(data);

        wss.clients.forEach((client) => {
            if (client.readyState === client.OPEN) {
                client.send(message);
            }
        });
    }

    wss.on('connection', (socket) => {
        console.log('WS client connected');

        broadcast({
            type: 'online_users',
            count: getRandomUsers()
        });

        socket.on('close', () => {
            console.log('WS client disconnected');
        });

        socket.on('error', (err) => {
            console.error('Socket error:', err);
        });
    });

    setInterval(() => {
        broadcast({
            type: 'online_users',
            count: getRandomUsers()
        });
    }, 3000);

    return wss;
}

module.exports = setupWebSocket;