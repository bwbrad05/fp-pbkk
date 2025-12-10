import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';
import { JwtAuthGuard } from '../src/auth/jwt-auth.guard';
import { ApplicationStatus, UserRole, Subject } from '@prisma/client';

describe('Full App E2E', () => {
  let app: INestApplication;
  let prisma: PrismaService;

  // Mock JWT guard
  const mockJwtGuard = {
    canActivate: (context) => {
      const req = context.switchToHttp().getRequest();
      req.user = { email: 'student1@example.com' }; // default test user
      return true;
    },
  };

  let studentProfileId: string;
  let tutorProfileId: string;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideGuard(JwtAuthGuard)
      .useValue(mockJwtGuard)
      .compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({ whitelist: true }));
    await app.init();

    prisma = app.get(PrismaService);

    // Ensure student and tutor exist
    const studentUser = await prisma.user.upsert({
      where: { email: 'student1@example.com' },
      update: {},
      create: {
        name: 'Student One',
        email: 'student1@example.com',
        password: 'password123',
        phoneNumber: '081234567890',
        role: UserRole.STUDENT,
      },
    });

    const studentProfile = await prisma.studentProfile.upsert({
      where: { userId: studentUser.id },
      update: {},
      create: {
        userId: studentUser.id,
        bio: 'I am a student looking for tutors in Math and Physics.',
        interests: [Subject.MATH, Subject.PHYSICS],
        school: 'High School A',
      },
    });
    studentProfileId = studentProfile.id;

    const tutorUser = await prisma.user.upsert({
      where: { email: 'tutor1@example.com' },
      update: {},
      create: {
        name: 'Tutor One',
        email: 'tutor1@example.com',
        password: 'password123',
        phoneNumber: '081234567891',
        role: UserRole.TUTOR,
      },
    });

    const tutorProfile = await prisma.tutorProfile.upsert({
      where: { userId: tutorUser.id },
      update: {},
      create: {
        userId: tutorUser.id,
        bio: 'I am an experienced Math and Physics tutor.',
        subjects: [Subject.MATH, Subject.PHYSICS],
        hourlyRate: 50,
        availability: {
          Monday: ['10:00', '14:00'],
          Wednesday: ['12:00', '16:00'],
        },
        experience: 5,
      },
    });
    tutorProfileId = tutorProfile.id;
  });

  afterAll(async () => {
    await prisma.$disconnect();
    await app.close();
  });

  // ============================
  // AUTH / USERS
  // ============================
  it('Should get student profile', async () => {
    const res = await request(app.getHttpServer())
      .get('/users/me')
      .expect(200);

    expect(res.body.email).toBe('student1@example.com');
  });

  // ============================
  // APPLICATIONS
  // ============================
  it('Student can apply to a tutor', async () => {
    const res = await request(app.getHttpServer())
      .post('/applications')
      .send({ tutorId: tutorProfileId })
      .expect(201);

    expect(res.body).toHaveProperty('id');
    expect(res.body.status).toBe(ApplicationStatus.PENDING);
  });

  it('Student can view own applications', async () => {
    const res = await request(app.getHttpServer())
      .get('/applications/student')
      .expect(200);

    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body.length).toBeGreaterThanOrEqual(1);
  });

  it('Student can cancel own application', async () => {
    const application = await prisma.application.create({
      data: { tutorId: tutorProfileId, studentId: studentProfileId },
    });

    const res = await request(app.getHttpServer())
      .delete(`/applications/${application.id}`)
      .expect(200);

    expect(res.body.id).toBe(application.id);
  });

  it('Tutor can update application status', async () => {
    const application = await prisma.application.create({
      data: { tutorId: tutorProfileId, studentId: studentProfileId },
    });

    // Mock as tutor
    mockJwtGuard.canActivate = (context) => {
      const req = context.switchToHttp().getRequest();
      req.user = { email: 'tutor1@example.com' };
      return true;
    };

    const res = await request(app.getHttpServer())
      .patch(`/applications/${application.id}/status`)
      .send({ status: ApplicationStatus.ACCEPTED })
      .expect(200);

    expect(res.body.status).toBe(ApplicationStatus.ACCEPTED);
  });

  // ============================
  // MATERIALS
  // ============================
  it('Tutor can create material', async () => {
    // Mock as tutor
    mockJwtGuard.canActivate = (context) => {
      const req = context.switchToHttp().getRequest();
      req.user = { email: 'tutor1@example.com' };
      return true;
    };

    const res = await request(app.getHttpServer())
      .post('/materials')
      .send({
        title: 'Physics Notes',
        fileUrl: 'https://example.com/physics.pdf',
      })
      .expect(201);

    expect(res.body).toHaveProperty('id');
    expect(res.body.title).toBe('Physics Notes');
  });

  it('Student can view materials', async () => {
    // Mock back as student
    mockJwtGuard.canActivate = (context) => {
      const req = context.switchToHttp().getRequest();
      req.user = { email: 'student1@example.com' };
      return true;
    };

    const res = await request(app.getHttpServer())
      .get('/materials')
      .expect(200);

    expect(Array.isArray(res.body)).toBe(true);
  });

  // ============================
  // REVIEWS
  // ============================
  it('Student can create review for a tutor', async () => {
    const res = await request(app.getHttpServer())
      .post('/reviews')
      .send({
        tutorId: tutorProfileId,
        rating: 5,
        comment: 'Excellent tutor!',
      })
      .expect(201);

    expect(res.body).toHaveProperty('id');
    expect(res.body.rating).toBe(5);
  });

  it('Tutor can view reviews', async () => {
    // Mock as tutor
    mockJwtGuard.canActivate = (context) => {
      const req = context.switchToHttp().getRequest();
      req.user = { email: 'tutor1@example.com' };
      return true;
    };

    const res = await request(app.getHttpServer())
      .get('/reviews/tutor')
      .expect(200);

    expect(Array.isArray(res.body)).toBe(true);
  });
});
