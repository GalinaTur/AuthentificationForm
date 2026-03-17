const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');
const { registerUser, loginUser, removeUser, changePassword } = require('./index');

const app = express();
const port = 3001;

app.use(cors());
app.use(bodyParser.json());

app.post('/register', async (req, res) => {
    const result = await registerUser(req.body);
    if (result.ok) {
        res.status(200).send(result);
    } else {
        res.status(400).send(result);
    }
});

app.post('/login', async (req, res) => {
    const result = await loginUser(req.body);
    if (result.ok) {
        res.status(200).send(result);
    } else {
        res.status(401).send(result);
    }
});

app.delete('/user', async (req, res) => {
    const result = await removeUser(req.body);
    if (result.ok) {
        res.status(200).send(result);
    } else {
        res.status(400).send(result);
    }
});

app.put('/password', async (req, res) => {
    const result = await changePassword(req.body);
    if (result.ok) {
        res.status(200).send(result);
    } else {
        res.status(400).send(result);
    }
});

app.listen(port, () => {
    console.log(`Server listening at http://localhost:${port}`);
});

