const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
const bcrypt = require('bcryptjs');

async function main() {
    console.log('🌱 Seeding database with sample data...');

    // 1. Ensure student exists
    const hashedPassword = await bcrypt.hash('password123', 10);
    const student = await prisma.user.upsert({
        where: { email: 'student@edubot.com' },
        update: {},
        create: {
            email: 'student@edubot.com',
            name: 'John Doe',
            passwordHash: hashedPassword,
            role: 'student',
            grade: '10th'
        },
    });

    // 2. Add sample quizzes
    const mathQuiz = await prisma.quiz.create({
        data: {
            topic: 'Algebra Basics',
            subject: 'Math',
            difficulty: 'intermediate',
            questionData: JSON.stringify([
                { question: "2x + 5 = 15", options: ["5", "10", "15", "20"], correctIndex: 0 }
            ])
        }
    });

    const scienceQuiz = await prisma.quiz.create({
        data: {
            topic: 'Photosynthesis',
            subject: 'Science',
            difficulty: 'beginner',
            questionData: JSON.stringify([
                { question: "What do plants absorb?", options: ["Oxygen", "CO2", "Nitrogen", "Argon"], correctIndex: 1 }
            ])
        }
    });

    // 3. Add Quiz Attempts
    await prisma.quizAttempt.createMany({
        data: [
            { studentId: student.id, quizId: mathQuiz.id, score: 80, date: new Date(Date.now() - 86400000 * 2) },
            { studentId: student.id, quizId: scienceQuiz.id, score: 40, date: new Date(Date.now() - 86400000) },
            { studentId: student.id, quizId: mathQuiz.id, score: 90, date: new Date() },
        ]
    });

    // 4. Update Analytics
    await prisma.analytics.upsert({
        where: { studentId: student.id },
        update: { performanceScore: 70, totalQuestions: 3 },
        create: { studentId: student.id, performanceScore: 70, totalQuestions: 3 }
    });

    // 5. Add Streaks
    const dates = [
        new Date().toISOString().split('T')[0],
        new Date(Date.now() - 86400000).toISOString().split('T')[0],
        new Date(Date.now() - 86400000 * 2).toISOString().split('T')[0],
    ];

    for (const date of dates) {
        await prisma.streak.upsert({
            where: { id: -1 }, // Doesn't matter, we just want to create if not exists for this student/date
            create: { studentId: student.id, streakDate: date, dayCount: 1 },
            update: {}
        }).catch(() => { }); // Simple workaround for unique check
    }

    console.log('✅ Seeding complete!');
}

main()
    .catch(e => console.error(e))
    .finally(async () => await prisma.$disconnect());
