const { auth, db } = require('../config/firebaseAdmin');

exports.signup = async (req, res) => {
    const { name, email, password } = req.body;
    try {
        // Prevent duplicate email registration via Firebase Auth
        const userRecord = await auth.createUser({
            email,
            password,
            displayName: name,
        });

        // Store additional user info in Firestore
        await db.collection('users').doc(userRecord.uid).set({
            name,
            email,
            createdAt: new Date().toISOString()
        });

        res.status(201).json({ message: 'User created successfully', uid: userRecord.uid });
    } catch (error) {
        console.error('Error creating user:', error);
        res.status(400).json({ error: error.message });
    }
};

exports.login = async (req, res) => {
    const { idToken } = req.body; // In a real app, you get this from client-side Firebase Auth
    try {
        const decodedToken = await auth.verifyIdToken(idToken);
        req.session.userId = decodedToken.uid;
        res.status(200).json({ message: 'Login successful' });
    } catch (error) {
        res.status(401).json({ error: 'Unauthorized' });
    }
};

exports.logout = (req, res) => {
    req.session.destroy();
    res.status(200).json({ message: 'Logged out successfully' });
};
