import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import dotenv from 'dotenv';
import { verifyToken, authorizeRole } from './middleware/auth.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());

let products = [];
let users = [];
let nextId = 1;
let nextUserId = 1;

app.post('/auth/register', async (req, res) => {
    const { username, password, role } = req.body;

    if (!username || !password) {
        return res.status(400).json({ error: 'Username and Password are required' });
    }

    const existingUser = users.find(u => u.username === username);
    if (existingUser) {
        return res.status(400).json({ error: 'Username already exists' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const newUser = {
        id: nextUserId++,
        username,
        password: hashedPassword,
        role: role || 'user'
    };

    users.push(newUser);

    res.status(201).json({
        message: 'User registered succesfully',
        user: { id: newUser.id, username: newUser.username, role: newUser.role }
    });
});

app.post('/auth/login', async (req, res) => {
    const { username, password } = req.body;

    if (!username || !password) {
        return res.status(400).json({ error: 'Username and Password required' });
    }

    const user = users.find(u => u.username ===username);
    if (!user) {
        return res.status(401).json({ error: 'Invalid credentials' });
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
        return res.status(401).json({ error: 'Invalid credentials' });
    }

    const token = jwt.sign(
        { id: user.id, username: username, role: user.role },
        process.env.JWT_SECRET,
        {  expiresIn: process.env.JWT_EXPIRES_IN }
    );

    res.json({
        message: 'Login successful',
        token,
        user: { id: user.id, username: user.username, role: user.role }
    });
});

app.post('/products', verifyToken, authorizeRole('admin'), (req, res) => {
    const { name, price, description } = req.body;

    if (!name || !price) {
        return res.status(400).json({ error: 'Name and price are required' });
    }

    const newProduct = {
        id: nextId++,
        name,
        price,
        description: description || '',
        createdAt: new Date().toISOString()
    };

    products.push(newProduct);
    res.status(201).json(newProduct);
});

app.get('/products', verifyToken, (req, res) => {
    res.json(products);
});

app.get('/products/:id', verifyToken, (req, res) => {
    const id = parseInt(req.params.id);
    const product = products.find(p => p.id === id);

    if (!product) {
        return res.status(404).json({ error: 'Product not found' });
    }

    res.json(product);
});

app.put('/products/:id', verifyToken, authorizeRole('admin'), (req, res) => {
    const id = parseInt(req.params.id);
    const { name, price, description } = req.body;

    const productIndex = products.findIndex(p => p.id === id);

    if (productIndex === -1) {
        return res.status(404).json({ error: 'Product not found' });
    }

    products[productIndex] = {
        ...products[productIndex],
        name: name || products[productIndex].name,
        price: price || products[productIndex].price,
        description: description !== undefined ? description : products[productIndex].description,
        updatedAt: new Date().toISOString()
    };

    res.json(products[productIndex]);
});


app.delete('/products/:id', verifyToken, authorizeRole('admin'), (req, res) => {
    const id = parseInt(req.params.id);
    const productIndex = products.findIndex(p => p.id === id);

    if (productIndex === -1) {
        return res.status(404).json({ error: 'Product not found' });
    }

    const deletedProduct = products.splice(productIndex, 1)[0];
    res.json({
        message: 'Product deleted successfully',
        product: deletedProduct
    });
});

app.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
});