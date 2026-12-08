import { cookies } from 'next/headers';
import { NextRequest, NextResponse } from 'next/server';
import { generateId, mutateDb, readDb } from '@/lib/store';
import { User, UserRole } from '@/lib/types';

const SESSION_COOKIE = 'legacycare_user_id';

function sanitizeUser(user: User) {
  const { password: _password, ...safe } = user;
  void _password;
  return safe;
}

export async function GET() {
  const db = readDb();
  const cookieStore = await cookies();
  const userId = cookieStore.get(SESSION_COOKIE)?.value;
  const activeUser =
    db.users.find((u) => u.id === userId) ?? db.users[0] ?? null;

  return NextResponse.json({
    user: activeUser ? sanitizeUser(activeUser) : null,
    demoUsers: db.users.map(sanitizeUser),
  });
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as {
      action: 'login' | 'register' | 'switch-role' | 'logout';
      email?: string;
      password?: string;
      name?: string;
      role?: UserRole;
      phone?: string;
      userId?: string;
    };

    if (body.action === 'logout') {
      const res = NextResponse.json({ ok: true, user: null });
      res.cookies.delete(SESSION_COOKIE);
      return res;
    }

    if (body.action === 'switch-role') {
      const db = readDb();
      let target: User | undefined;
      if (body.userId) {
        target = db.users.find((u) => u.id === body.userId);
      } else if (body.role) {
        target = db.users.find((u) => u.role === body.role);
      }
      if (!target) {
        return NextResponse.json(
          { error: 'Demo user for role not found.' },
          { status: 404 }
        );
      }
      const res = NextResponse.json({ user: sanitizeUser(target) });
      res.cookies.set(SESSION_COOKIE, target.id, {
        path: '/',
        maxAge: 60 * 60 * 24 * 7,
        sameSite: 'lax',
      });
      return res;
    }

    if (body.action === 'login') {
      const db = readDb();
      const email = (body.email ?? '').trim().toLowerCase();
      const password = body.password ?? '';
      const found = db.users.find(
        (u) => u.email.toLowerCase() === email && u.password === password
      );
      if (!found) {
        return NextResponse.json(
          { error: 'Invalid email or password.' },
          { status: 401 }
        );
      }
      const res = NextResponse.json({ user: sanitizeUser(found) });
      res.cookies.set(SESSION_COOKIE, found.id, {
        path: '/',
        maxAge: 60 * 60 * 24 * 7,
        sameSite: 'lax',
      });
      return res;
    }

    if (body.action === 'register') {
      const name = (body.name ?? '').trim();
      const email = (body.email ?? '').trim().toLowerCase();
      const password = body.password ?? '';
      const role: UserRole = body.role ?? 'planner';

      if (!name || !email || !password) {
        return NextResponse.json(
          { error: 'Name, email, and password are required.' },
          { status: 400 }
        );
      }

      const db = readDb();
      if (db.users.some((u) => u.email.toLowerCase() === email)) {
        return NextResponse.json(
          { error: 'An account with this email already exists.' },
          { status: 409 }
        );
      }

      const newUser: User = {
        id: generateId('user'),
        name,
        email,
        password,
        role,
        phone: body.phone?.trim() || undefined,
        createdAt: new Date().toISOString(),
      };

      mutateDb((draft) => {
        draft.users.push(newUser);
        if (role === 'provider') {
          const newProviderId = generateId('prov');
          newUser.providerId = newProviderId;
          draft.providers.push({
            id: newProviderId,
            name: `${name} Care Services`,
            category: 'Funeral Agency',
            city: 'Bengaluru',
            contactPerson: name,
            phone: body.phone?.trim() || '+91 98000 00000',
            email,
            address: 'Address pending verification',
            description: 'Newly registered service provider awaiting admin verification.',
            verified: false,
            status: 'Pending',
            rating: 5.0,
            ownerUserId: newUser.id,
            createdAt: new Date().toISOString(),
            services: [
              {
                id: generateId('srv'),
                name: 'Standard Dignity Coordination',
                description: 'Base ceremony and documentation coordination package.',
                price: 18000,
                unit: 'flat package',
                available: true,
              },
            ],
          });
          draft.logs.unshift({
            id: generateId('log'),
            timestamp: new Date().toISOString(),
            severity: 'Info',
            category: 'Verification',
            actor: name,
            message: `New provider "${name} Care Services" registered and queued for verification.`,
            resolved: false,
          });
        }
      });

      const res = NextResponse.json({ user: sanitizeUser(newUser) }, { status: 201 });
      res.cookies.set(SESSION_COOKIE, newUser.id, {
        path: '/',
        maxAge: 60 * 60 * 24 * 7,
        sameSite: 'lax',
      });
      return res;
    }

    return NextResponse.json({ error: 'Unsupported action.' }, { status: 400 });
  } catch {
    return NextResponse.json({ error: 'Invalid request payload.' }, { status: 400 });
  }
}
