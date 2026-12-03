-- Core tables for phases 1-3. Routines, goals, photos and extra exercise types come in later migrations.
-- Every table carries user_id → neon_auth."user" (managed by Neon Auth; never altered here).
-- Child → parent links use (id, user_id) composite keys so a row can never point at another user's row.
-- Those links use the default NO ACTION: deleting a parent that still has children fails (the app archives instead),
-- while deleting the user cascades through every table in one statement.

create type fitness_goal as enum ('weight_loss', 'body_recomposition', 'weight_gain', 'muscle_gain');

create table user_profiles (
  user_id       uuid primary key references neon_auth."user" (id) on delete cascade,
  name          text not null check (length(trim(name)) between 1 and 100),
  height_cm     numeric(4, 1) not null check (height_cm between 50 and 300),
  fitness_goal  fitness_goal not null,
  date_of_birth date,
  gender        text check (length(gender) <= 50),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

-- One row per user per day; history is never overwritten. Current weight = latest row with weight_kg.
create table body_measurements (
  id           bigint generated always as identity primary key,
  user_id      uuid not null references neon_auth."user" (id) on delete cascade,
  measured_on  date not null,
  weight_kg    numeric(5, 2) check (weight_kg > 0 and weight_kg < 700),
  body_fat_pct numeric(4, 1) check (body_fat_pct between 0 and 100),
  waist_cm     numeric(5, 1) check (waist_cm > 0),
  chest_cm     numeric(5, 1) check (chest_cm > 0),
  arm_cm       numeric(5, 1) check (arm_cm > 0),
  thigh_cm     numeric(5, 1) check (thigh_cm > 0),
  hip_cm       numeric(5, 1) check (hip_cm > 0),
  neck_cm      numeric(5, 1) check (neck_cm > 0),
  notes        text,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  unique (user_id, measured_on),
  check (num_nonnulls(weight_kg, body_fat_pct, waist_cm, chest_cm, arm_cm, thigh_cm, hip_cm, neck_cm) > 0)
);

-- Body parts (Chest, Back...). Defaults are copied per user at onboarding.
create table main_categories (
  id          bigint generated always as identity primary key,
  user_id     uuid not null references neon_auth."user" (id) on delete cascade,
  name        text not null check (length(trim(name)) between 1 and 60),
  description text,
  sort_order  integer not null default 0,
  archived_at timestamptz,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  unique (id, user_id)
);
create unique index main_categories_active_name on main_categories (user_id, lower(name)) where archived_at is null;

create table exercises (
  id               bigint generated always as identity primary key,
  user_id          uuid not null references neon_auth."user" (id) on delete cascade,
  main_category_id bigint not null,
  name             text not null check (length(trim(name)) between 1 and 80),
  description      text,
  archived_at      timestamptz,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  unique (id, user_id),
  foreign key (main_category_id, user_id) references main_categories (id, user_id)
);
create unique index exercises_active_name on exercises (main_category_id, lower(name)) where archived_at is null;

-- One gym visit. performed_on is the user's local calendar date.
create table workouts (
  id           bigint generated always as identity primary key,
  user_id      uuid not null references neon_auth."user" (id) on delete cascade,
  performed_on date not null,
  started_at   timestamptz,
  ended_at     timestamptz check (ended_at >= started_at),
  notes        text,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  unique (id, user_id)
);
create index workouts_user_date on workouts (user_id, performed_on desc, id desc);

-- One exercise inside a workout (the "exercise record").
create table workout_exercises (
  id          bigint generated always as identity primary key,
  user_id     uuid not null references neon_auth."user" (id) on delete cascade,
  workout_id  bigint not null,
  exercise_id bigint not null,
  position    smallint not null default 0,
  notes       text,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  foreign key (workout_id, user_id) references workouts (id, user_id) on delete cascade,
  foreign key (exercise_id, user_id) references exercises (id, user_id)
);
create index workout_exercises_exercise on workout_exercises (exercise_id);
create index workout_exercises_workout on workout_exercises (workout_id, position);

create table exercise_sets (
  id                  bigint generated always as identity primary key,
  workout_exercise_id bigint not null references workout_exercises (id) on delete cascade,
  set_number          smallint not null check (set_number > 0),
  set_type            text not null default 'working' check (set_type in ('warmup', 'working', 'drop', 'failure')),
  weight_kg           numeric(6, 2) not null default 0 check (weight_kg >= 0), -- 0 = bodyweight
  reps                smallint not null check (reps > 0),
  created_at          timestamptz not null default now(),
  unique (workout_exercise_id, set_number)
);
