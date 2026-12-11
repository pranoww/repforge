-- Workout split: one per user. Days are ordered; each day has body parts and an ordered list of exercises.
-- Same conventions as 001: child → parent links use (id, user_id) so a row can never point at another user's row.
-- Removing a body part or exercise (the app only hard-deletes unused ones) drops it from the split.

create table splits (
  user_id    uuid primary key references neon_auth."user" (id) on delete cascade,
  preset     text not null check (preset in ('ppl', 'bro', 'upper_lower', 'full_body', 'custom')),
  updated_at timestamptz not null default now()
);

create table split_days (
  id       bigint generated always as identity primary key,
  user_id  uuid not null references splits (user_id) on delete cascade,
  name     text not null check (length(trim(name)) between 1 and 60),
  position smallint not null,
  unique (id, user_id)
);
create index split_days_user on split_days (user_id, position);

create table split_day_body_parts (
  split_day_id     bigint not null,
  main_category_id bigint not null,
  user_id          uuid not null,
  primary key (split_day_id, main_category_id),
  foreign key (split_day_id, user_id) references split_days (id, user_id) on delete cascade,
  foreign key (main_category_id, user_id) references main_categories (id, user_id) on delete cascade
);

create table split_day_exercises (
  split_day_id bigint not null,
  exercise_id  bigint not null,
  user_id      uuid not null,
  position     smallint not null,
  primary key (split_day_id, exercise_id),
  foreign key (split_day_id, user_id) references split_days (id, user_id) on delete cascade,
  foreign key (exercise_id, user_id) references exercises (id, user_id) on delete cascade
);

-- The split day a workout was started from. Deleting the day keeps the workout (only this column is cleared).
alter table workouts add column split_day_id bigint;
alter table workouts add constraint workouts_split_day_fk
  foreign key (split_day_id, user_id) references split_days (id, user_id) on delete set null (split_day_id);
