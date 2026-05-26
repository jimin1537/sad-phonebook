-- Supabase SQL Editor용 설정 스크립트
-- 이 쿼리를 복사하여 Supabase의 SQL Editor에서 실행해 주세요.

-- 1. contacts 테이블 생성
create table if not exists contacts (
  id bigint generated always as identity primary key,
  name text not null,
  phone text not null,
  email text,
  group_name text default '미지정',
  created_at timestamptz default now()
);

-- 2. 로그인 없이 사용 가능하도록 Row Level Security(RLS) 비활성화
alter table contacts disable row level security;

-- 3. (선택사항) RLS가 켜져 있어도 작동하게 하려면 아래 정책(Policy) 사용 가능
-- alter table contacts enable row level security;
-- create policy "Allow public read access" on contacts for select using (true);
-- create policy "Allow public insert access" on contacts for insert with check (true);
-- create policy "Allow public update access" on contacts for update using (true);
-- create policy "Allow public delete access" on contacts for delete using (true);
