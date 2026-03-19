const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');
const {registerUser, loginUser, removeUser, changePassword} = require('./index');
const http = require('http');
const setupWebSocket = require('./websocket');
const swaggerUi = require('swagger-ui-express');
const swaggerJsdoc = require('swagger-jsdoc');

const app = express();
const port = 3001;

// create real HTTP server
const server = http.createServer(app);
setupWebSocket(server);

app.use(cors());
app.use(bodyParser.json());

const options = {
    definition: {
        openapi: '3.0.0',
        info: {title: 'Auth API', version: '1.0.0'},
        servers: [{url: `http://localhost:${port}`}],
    },
    apis: ['./server.js'],
}

const swaggerSpec = swaggerJsdoc(options);

app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));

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

server.listen(port, () => {
    console.log(`Server listening at http://localhost:${port}`);
});

/**
 * @swagger
 * components:
 *   schemas:
 *     Auth:
 *       required: [userName, password]
 *       properties: {userName: {type: string}, password: {type: string}}
 *     Pass:
 *       required: [userName, oldPassword, newPassword]
 *       properties: {userName: {type: string}, oldPassword: {type: string}, newPassword: {type: string}}
 *     Resp:
 *       properties: {ok: {type: boolean}, message: {type: string}}
 * /register:
 *   post:
 *     requestBody: {content: {application/json: {schema: {$ref: '#/components/schemas/Auth'}}}}
 *     responses:
 *       200: {description: OK, content: {application/json: {schema: {$ref: '#/components/schemas/Resp'}}}}
 *       400: {description: Err, content: {application/json: {schema: {$ref: '#/components/schemas/Resp'}}}}
 * /login:
 *   post:
 *     requestBody: {content: {application/json: {schema: {$ref: '#/components/schemas/Auth'}}}}
 *     responses:
 *       200: {description: OK, content: {application/json: {schema: {$ref: '#/components/schemas/Resp'}}}}
 *       401: {description: Err, content: {application/json: {schema: {$ref: '#/components/schemas/Resp'}}}}
 * /user:
 *   delete:
 *     requestBody: {content: {application/json: {schema: {$ref: '#/components/schemas/Auth'}}}}
 *     responses:
 *       200: {description: OK, content: {application/json: {schema: {$ref: '#/components/schemas/Resp'}}}}
 *       400: {description: Err, content: {application/json: {schema: {$ref: '#/components/schemas/Resp'}}}}
 * /password:
 *   put:
 *     requestBody: {content: {application/json: {schema: {$ref: '#/components/schemas/Pass'}}}}
 *     responses:
 *       200: {description: OK, content: {application/json: {schema: {$ref: '#/components/schemas/Resp'}}}}
 *       400: {description: Err, content: {application/json: {schema: {$ref: '#/components/schemas/Resp'}}}}
 */

