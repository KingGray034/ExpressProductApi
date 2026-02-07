import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import dotenv from 'dotenv';
import axios from 'axios';
import { verifyToken, authorizeRole } from './middleware/auth.js';
import upload from './config/multer.js';
import uploadToCloudinary from './utils/imageUpload.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());

let products = [];
let users = [];
let todos = [];
let nextId = 1;
let nextUserId = 1;
let nextTodoId = 1;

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

app.post('/products', verifyToken, authorizeRole('admin'), upload.single('image'), async (req, res) => {
    try {
        console.log('req.body:', req.body);
        console.log('req.file:', req.file);

        const { name, price, description } = req.body;

        if (!name || !price) {
            return res.status(400).json({ error: 'Name and price are required' });
        }

        let imageUrl = '';

        if (req.file) {
            console.log('Uploading image to cloudinary...');
            imageUrl = await uploadToCloudinary(req.file.buffer);
            console.log('Image uploaded successfully:', imageUrl);
        }

        const newProduct = {
            id: nextId++,
            name,
            price: parseFloat(price),
            description: description || '',
            imageUrl: imageUrl,
            createdAt: new Date().toISOString()
        };

        products.push(newProduct);
        res.status(201).json(newProduct);
    } catch (error) {
         console.error('Error creating product:', error);
         res.status(500).json({
            error: 'Failed to create product',
            details: error.message
         });
    }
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

app.put('/products/:id', verifyToken, authorizeRole('admin'), upload.single('image'), async (req, res) => {
    try {
        const id = parseInt(req.params.id);
        const { name, price, description } = req.body;

        const productIndex = products.findIndex(p => p.id === id);

        if (productIndex === -1) {
            return res.status(404).json({ error: 'Product not found' });
        }

        let imageUrl = products[productIndex].imageUrl

        if (req.file) {
            console.log('Uploading image to cloudinary...');
            imageUrl = await uploadToCloudinary(req.file.buffer);
            console.log('New image uploaded:', imageUrl);
        }

        products[productIndex] = {
            ...products[productIndex],
            name: name || products[productIndex].name,
            price: price ? parseFloat(price) : products[productIndex].price,
            description: description !== undefined ? description : products[productIndex].description,
            imageUrl: imageUrl,
            updatedAt: new Date().toISOString()
        };

        res.json(products[productIndex]);
    } catch (error) {
        console.error('Error updating product:', error);
        res.status(500).json({
            error: 'Failed to update product',
            details: error.message
        });
    }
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

app.get('/api/fetch-todo', verifyToken, async (req, res) => {
    try {
        console.log('Fetching data from external API...');

        const response = await axios.get('https://jsonplaceholder.typicode.com/todos/1');

        console.log('External API response:', response.data);

        const todoData = {
            id: nextTodoId++,
            externalId: response.data.id,
            userId: response.data.userId,
            title: response.data.title,
            completed: response.data.completed,
            fetchedAt: new Date().toISOString()
        };

        todos.push(todoData);

        res.status(200).json({
            message: 'Todo fetched and saved successfully',
            data: todoData,
            totalTodos: todos.length
        });
    } catch (error) {
        console.error('Error fetching external API:', error);
        res.status(500).json({
            error: 'Failed to fetch external data',
            details: error.message
        });
    }
});

app.get('/api/todos', verifyToken, (req, res) => {
    res.json({
        count: todos.length,
        todos: todos
    });
});

app.get('/api/todos/:id', verifyToken, (req, res) => {
    const id = parseInt(req.params.id);
    const todo = todos.find(t => t.id === id);

    if (!todo) {
        return res.status(404).json({ error: 'Todo not found' });
    }

    res.json(todo);
})

app.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
});