# O SUNG RF VINA 제품 카탈로그

공개 제품 조회 페이지와 관리자 전용 엑셀 업데이트 페이지로 구성된 Next.js + Supabase 프로젝트입니다.

## 구현 기능
- 공개 페이지: 로그인 없이 제품 조회
- 검색: 제품 CODE, 분류, 색상, 두께, 숫자형 이형력 범위
- 제품 상세: 원본 엑셀 물성 및 특성 표시
- 비교: 최대 4개 제품 물성 비교
- 관리자: 이메일/비밀번호 로그인
- 엑셀 업로드: 기준 엑셀의 `분류`, `CODE` 헤더를 찾아 제품 데이터 읽기
- 데이터 교체: 검증 후 제품 전체를 원자적으로 교체
- 이력/복구: 원본 엑셀을 비공개 Storage에 보관하고 이전 파일로 복구
- CODE 중복: 자동 삭제하지 않고 별도 행으로 모두 보존

## 1. Supabase 준비
1. Supabase 프로젝트를 엽니다.
2. 왼쪽 메뉴의 **SQL Editor**에서 `supabase/schema.sql` 파일 내용을 붙여넣고 Run을 누릅니다.
3. **Project Settings → API**에서 Project URL과 anon/public key를 복사합니다.
4. Supabase **Authentication → Users**에서 관리자 이메일/비밀번호 계정을 생성합니다.
5. SQL Editor에서 아래 SQL의 이메일을 실제 관리자 이메일로 바꾸어 실행합니다.

```sql
insert into public.admin_users(user_id)
select id from auth.users where email = '관리자이메일@example.com'
on conflict (user_id) do nothing;
```

관리자 권한은 이 테이블에 등록된 사용자에게만 부여됩니다. 일반 회원가입은 홈페이지에 제공하지 않습니다.

## 2. 로컬 실행
1. Node.js LTS를 설치합니다.
2. 프로젝트 폴더에서 터미널을 엽니다.
3. 아래 명령을 실행합니다.

```bash
npm install
```

4. `.env.example`을 복사해 `.env.local`로 이름을 바꾸고 Supabase 값을 입력합니다.

```env
NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_KEY
```

5. 실행합니다.

```bash
npm run dev
```

브라우저에서 `http://localhost:3000`을 엽니다.

## 3. GitHub 업로드
1. GitHub에서 새 Repository를 만듭니다. 예: `osung-product-catalog`
2. 이 프로젝트 파일을 Repository에 업로드합니다.
3. `.env.local`은 절대 업로드하지 않습니다.

## 4. Vercel 배포
1. Vercel에서 **Add New → Project**를 선택합니다.
2. GitHub Repository를 연결합니다.
3. Environment Variables에 다음 두 값을 등록합니다.
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
4. Deploy를 누릅니다.
5. 배포 완료 후 발급되는 `프로젝트명.vercel.app` 주소를 누구에게나 공유할 수 있습니다.

이후 GitHub의 main 브랜치에 변경 사항을 올리면 Vercel이 자동 배포합니다. 제품 엑셀 업데이트는 코드 배포가 아니라 홈페이지의 `/admin`에서 수행합니다.

## 5. 엑셀 업로드 방법
1. 공개 홈페이지 주소 뒤에 `/admin`을 붙여 접속합니다.
2. 관리자 이메일/비밀번호로 로그인합니다.
3. 새 `.xlsx` 파일을 선택합니다.
4. 파일 검사 결과와 경고를 확인합니다.
5. **검증 완료 · 홈페이지 데이터 교체**를 누릅니다.
6. 성공 메시지와 업데이트 이력을 확인합니다.

기존 데이터는 새 파일 반영이 완료되는 데이터베이스 트랜잭션 안에서 교체됩니다. 원본 엑셀 파일은 비공개 Storage에 남아 복구에 사용할 수 있습니다.

## 데이터 형식 주의
- 첫 번째 제품 데이터 시트에 `분류`, `CODE` 열이 있어야 합니다.
- 권장 헤더는 기준 엑셀의 12개 열 구조입니다: No., 분류, CODE, 색상, 두께(㎛), 이형력(gf/25mm), 이형력(공차)(gf/25mm), 잔류점착률(%), 점착력(gf/25mm), 점착력(공차)(gf/25mm), 특성, 상세
- 숫자로 비교할 이형력은 숫자만 입력된 값이어야 합니다. `OVER 80` 등 문자열은 원문 그대로 보존되며 범위 검색 계산에는 포함되지 않습니다.
- CODE 중복은 같은 CODE라도 색상/특성 등이 다를 수 있어 모두 보존합니다.
- 업로드 이력의 원본 파일을 보관하므로 Supabase Storage 용량 및 백업 정책을 정기적으로 확인하세요.

## 현재 버전의 제한 및 후속 개선 권장
- 목록은 페이지당 50개 표시합니다.
- 이형력 범위 필터는 숫자로만 인식되는 값에 적용됩니다.
- 잔류점착률 및 점착력은 원본 문자열을 표시하며, `OVER 90`과 같은 표현을 임의로 숫자화하지 않습니다.
- 업로드 이력은 최근 30개까지 관리자 화면에 표시합니다. 실제 보관 기간은 Storage 용량/회사 정책에 맞춰 정해야 합니다.
- 현재 구조는 제품 행을 교체하며, 기존 버전의 원본 엑셀은 비공개 Storage에 저장합니다. 이력에 등록된 파일을 복구하면 새 이력 항목으로 다시 기록됩니다.
