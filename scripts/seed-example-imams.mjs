#!/usr/bin/env node

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { createClient } from '@supabase/supabase-js';

function loadEnvLocal() {
  const envPath = path.resolve(process.cwd(), '.env.local');
  if (!fs.existsSync(envPath)) return;
  const content = fs.readFileSync(envPath, 'utf8');
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eqIndex = line.indexOf('=');
    if (eqIndex <= 0) continue;
    const key = line.slice(0, eqIndex).trim();
    const val = line.slice(eqIndex + 1).trim();
    const existing = process.env[key];
    if (!existing || existing.includes('your_secret_key_here')) {
      process.env[key] = val;
    }
  }
}

function generateStrongPassword() {
  return `Waffer!${crypto.randomBytes(6).toString('base64url')}9`;
}

loadEnvLocal();

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL;
const secretKey = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !secretKey || secretKey.includes('your_secret_key_here')) {
  console.error(
    '\n[ERROR] Please set a valid SUPABASE_SECRET_KEY in .env.local before running this script.\n' +
      'Get your Secret Key / Service Role Key from Supabase Dashboard -> Project Settings -> API.\n'
  );
  process.exit(1);
}

const supabase = createClient(supabaseUrl, secretKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const EXAMPLE_MOSQUES = [
  {
    slug: 'al-noor-mosque',
    name: 'مسجد النور',
    governorate: 'عمان',
    area: 'العبدلي',
    address: 'بجانب المدخل الرئيسي لمسجد النور، العبدلي، عمان',
    lat: 31.9632,
    lng: 35.9102,
    refrigerator: {
      code: 'FRIDGE-ALNOOR-001',
      name: 'ثلاجة خير مسجد النور',
      location_description: 'الساحة الخارجية بجوار المدخل الرئيسي لمسجد النور',
    },
    imam: {
      email: 'imam.alnoor@wevo.click',
      full_name: 'إمام مسجد النور',
      password: process.env.SEED_IMAM_ALNOOR_PASSWORD || generateStrongPassword(),
    },
  },
  {
    slug: 'al-farooq-mosque',
    name: 'مسجد الفاروق عمر بن الخطاب',
    governorate: 'عمان',
    area: 'الجبيهة',
    address: 'شارع ياجوز، بجوار البوابة الشرقية لمسجد الفاروق، الجبيهة، عمان',
    lat: 32.0225,
    lng: 35.8712,
    refrigerator: {
      code: 'FRIDGE-ALFAROOQ-002',
      name: 'ثلاجة خير مسجد الفاروق',
      location_description: 'المدخل الشرقي للساحة الخارجية لمسجد الفاروق',
    },
    imam: {
      email: 'imam.alfarooq@wevo.click',
      full_name: 'إمام مسجد الفاروق',
      password: process.env.SEED_IMAM_ALFAROOQ_PASSWORD || generateStrongPassword(),
    },
  },
];

async function findUserByEmail(email) {
  let page = 1;
  while (page <= 10) {
    const { data, error } = await supabase.auth.admin.listUsers({ page, perPage: 200 });
    if (error || !data?.users?.length) return null;
    const matched = data.users.find((u) => (u.email || '').toLowerCase() === email.toLowerCase());
    if (matched) return matched;
    if (data.users.length < 200) break;
    page += 1;
  }
  return null;
}

async function main() {
  console.log('=== Provisioning Two Example Mosques & Imam Accounts ===\n');

  const provisioned = [];

  for (const item of EXAMPLE_MOSQUES) {
    // 1. Ensure mosque exists
    let { data: mosque } = await supabase
      .from('mosques')
      .select('*')
      .eq('slug', item.slug)
      .maybeSingle();

    if (!mosque) {
      const { data: createdMosque, error: mosqueErr } = await supabase
        .from('mosques')
        .insert({
          slug: item.slug,
          name: item.name,
          governorate: item.governorate,
          area: item.area,
          address: item.address,
          lat: item.lat,
          lng: item.lng,
          is_active: true,
        })
        .select('*')
        .single();

      if (mosqueErr || !createdMosque) {
        throw new Error(
          `Failed creating mosque ${item.slug}: ${mosqueErr?.message || 'Run SQL migration first!'}`
        );
      }
      mosque = createdMosque;
    }

    // 2. Ensure charity refrigerator exists
    let { data: fridge } = await supabase
      .from('charity_refrigerators')
      .select('*')
      .eq('mosque_id', mosque.id)
      .maybeSingle();

    if (!fridge) {
      const { data: createdFridge, error: fridgeErr } = await supabase
        .from('charity_refrigerators')
        .insert({
          code: item.refrigerator.code,
          mosque_id: mosque.id,
          name: item.refrigerator.name,
          location_description: item.refrigerator.location_description,
          food_available: false,
        })
        .select('*')
        .single();

      if (fridgeErr || !createdFridge) {
        throw new Error(`Failed creating refrigerator for ${item.slug}: ${fridgeErr?.message}`);
      }
      fridge = createdFridge;
    }

    // 3. Create or update Imam Auth user
    let authUser = await findUserByEmail(item.imam.email);
    if (!authUser) {
      const { data: createdUser, error: userErr } = await supabase.auth.admin.createUser({
        email: item.imam.email,
        password: item.imam.password,
        email_confirm: true,
        user_metadata: { full_name: item.imam.full_name, role: 'imam' },
        app_metadata: {
          role: 'imam',
          mosque_id: mosque.id,
          refrigerator_id: fridge.id,
        },
      });
      if (userErr || !createdUser?.user) {
        throw new Error(`Failed creating Imam user ${item.imam.email}: ${userErr?.message}`);
      }
      authUser = createdUser.user;
    } else {
      const { data: updatedUser, error: updErr } = await supabase.auth.admin.updateUserById(
        authUser.id,
        {
          password: item.imam.password,
          email_confirm: true,
          user_metadata: { full_name: item.imam.full_name, role: 'imam' },
          app_metadata: {
            role: 'imam',
            mosque_id: mosque.id,
            refrigerator_id: fridge.id,
          },
        }
      );
      if (updErr || !updatedUser?.user) {
        throw new Error(`Failed updating Imam user ${item.imam.email}: ${updErr?.message}`);
      }
      authUser = updatedUser.user;
    }

    // 4. Upsert profiles row
    const { error: profErr } = await supabase.from('profiles').upsert({
      id: authUser.id,
      email: item.imam.email,
      full_name: item.imam.full_name,
      role: 'imam',
      updated_at: new Date().toISOString(),
    });
    if (profErr) {
      throw new Error(`Failed upserting profile for ${item.imam.email}: ${profErr.message}`);
    }

    // 5. Upsert 1-to-1 mosque_imam_assignments link
    const { error: assignErr } = await supabase.from('mosque_imam_assignments').upsert(
      {
        user_id: authUser.id,
        email: item.imam.email,
        full_name: item.imam.full_name,
        mosque_id: mosque.id,
        refrigerator_id: fridge.id,
        is_active: true,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'mosque_id' }
    );
    if (assignErr) {
      throw new Error(`Failed linking Imam ${item.imam.email}: ${assignErr.message}`);
    }

    provisioned.push({
      mosque: mosque.name,
      area: `${mosque.area}, ${mosque.governorate}`,
      refrigerator: fridge.code,
      email: item.imam.email,
      password: item.imam.password,
    });
  }

  console.log('Success! Provisioned Imam accounts:\n');
  for (const p of provisioned) {
    console.log(`Mosque:       ${p.mosque} (${p.area})`);
    console.log(`Refrigerator: ${p.refrigerator}`);
    console.log(`Imam Email:   ${p.email}`);
    console.log(`Password:     ${p.password}`);
    console.log('Login URL:    https://wevo.click/imam\n');
  }
}

main().catch((err) => {
  console.error('\n[SEED FAILED]', err.message || err);
  process.exit(1);
});
