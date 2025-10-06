from fastapi import FastAPI, APIRouter, HTTPException, BackgroundTasks, Depends, Header
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, EmailStr
from typing import List, Optional, Dict, Any
import uuid
from datetime import datetime, timezone, timedelta
import asyncio
import subprocess
import json
import jwt
from passlib.context import CryptContext

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# Security
SECRET_KEY = os.environ.get('JWT_SECRET_KEY', 'your-secret-key-change-in-production')
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 1440  # 24 hours

# Use sha256_crypt instead of bcrypt to avoid byte length issues
pwd_context = CryptContext(schemes=["sha256_crypt"], deprecated="auto")
security = HTTPBearer()

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Create the main app without a prefix
app = FastAPI()

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

# ==================== AUTHENTICATION MODELS ====================

class User(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    username: str
    email: Optional[str] = None
    role: str  # 'admin' or 'user'
    full_name: Optional[str] = None
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())

class UserInDB(User):
    hashed_password: str

class UserCreate(BaseModel):
    username: str
    password: str
    email: Optional[str] = None
    full_name: Optional[str] = None
    role: str = 'user'

class UserLogin(BaseModel):
    username: str
    password: str

class Token(BaseModel):
    access_token: str
    token_type: str
    user: User

# ==================== DATA MODELS ====================

class Environment(BaseModel):
    id: str
    name: str
    vcenter_host: str
    description: Optional[str] = None

class VM(BaseModel):
    id: str
    name: str
    status: str
    cpu: int
    memory_gb: int
    os: str
    storage_gb: int
    ip_address: Optional[str] = None
    environment_id: str

class MigrationTask(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    vm_ids: List[str]
    vm_names: List[str]
    environment_id: str
    status: str
    created_at: str
    updated_at: str
    created_by: str  # username
    pre_migration_status: Optional[str] = None
    migration_status: Optional[str] = None
    post_migration_status: Optional[str] = None
    error_message: Optional[str] = None
    logs: List[str] = Field(default_factory=list)

class MigrationRequest(BaseModel):
    vm_ids: List[str]
    environment_id: str

class VCenterConfig(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    vcenter_host: str
    username: str
    password: str
    description: Optional[str] = None
    datacenter: Optional[str] = None
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())
    updated_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())

class VCenterConfigCreate(BaseModel):
    name: str
    vcenter_host: str
    username: str
    password: str
    description: Optional[str] = None
    datacenter: Optional[str] = None

class OpenShiftConfig(BaseModel):
    id: str = "openshift_config"
    api_url: str
    token: str
    namespace: str = "default"
    verify_ssl: bool = False
    updated_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())

class OpenShiftConfigUpdate(BaseModel):
    api_url: str
    token: str
    namespace: Optional[str] = "default"
    verify_ssl: Optional[bool] = False

class AnsibleConfig(BaseModel):
    id: str = "ansible_config"
    host: str
    username: str
    playbook_path: str
    ssh_key_path: Optional[str] = None
    updated_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())

class AnsibleConfigUpdate(BaseModel):
    host: str
    username: str
    playbook_path: str
    ssh_key_path: Optional[str] = None

# ==================== AUTHENTICATION FUNCTIONS ====================

# ==================== AUTHENTICATION FUNCTIONS ====================

def verify_password(plain_password: str, hashed_password: str) -> bool:
    return pwd_context.verify(plain_password, hashed_password)

def get_password_hash(password: str) -> str:
    return pwd_context.hash(password)

def create_access_token(data: dict, expires_delta: Optional[timedelta] = None):
    to_encode = data.copy()
    if expires_delta:
        expire = datetime.now(timezone.utc) + expires_delta
    else:
        expire = datetime.now(timezone.utc) + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)
    return encoded_jwt

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)) -> User:
    try:
        token = credentials.credentials
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        username: str = payload.get("sub")
        if username is None:
            raise HTTPException(status_code=401, detail="Invalid authentication credentials")
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token has expired")
    except jwt.JWTError:
        raise HTTPException(status_code=401, detail="Invalid authentication credentials")
    
    user_dict = await db.users.find_one({"username": username})
    if user_dict is None:
        raise HTTPException(status_code=401, detail="User not found")
    
    return User(**user_dict)

async def get_current_admin(current_user: User = Depends(get_current_user)) -> User:
    if current_user.role != 'admin':
        raise HTTPException(status_code=403, detail="Admin access required")
    return current_user

# ==================== MOCK DATA ====================

MOCK_ENVIRONMENTS = [
    {
        "id": "env-1",
        "name": "Production vCenter",
        "vcenter_host": "vcenter-prod.example.com",
        "description": "Production VMware environment"
    },
    {
        "id": "env-2",
        "name": "Development vCenter",
        "vcenter_host": "vcenter-dev.example.com",
        "description": "Development VMware environment"
    },
    {
        "id": "env-3",
        "name": "Staging vCenter",
        "vcenter_host": "vcenter-staging.example.com",
        "description": "Staging VMware environment"
    }
]

MOCK_VMS = {
    "env-1": [
        {
            "id": "vm-1",
            "name": "web-server-01",
            "status": "Running",
            "cpu": 4,
            "memory_gb": 16,
            "os": "Red Hat Enterprise Linux 8",
            "storage_gb": 100,
            "ip_address": "192.168.1.10",
            "environment_id": "env-1"
        },
        {
            "id": "vm-2",
            "name": "database-server-01",
            "status": "Running",
            "cpu": 8,
            "memory_gb": 32,
            "os": "Red Hat Enterprise Linux 8",
            "storage_gb": 500,
            "ip_address": "192.168.1.11",
            "environment_id": "env-1"
        },
        {
            "id": "vm-3",
            "name": "app-server-01",
            "status": "Running",
            "cpu": 4,
            "memory_gb": 16,
            "os": "CentOS 8",
            "storage_gb": 200,
            "ip_address": "192.168.1.12",
            "environment_id": "env-1"
        },
        {
            "id": "vm-4",
            "name": "monitoring-server",
            "status": "Running",
            "cpu": 2,
            "memory_gb": 8,
            "os": "Ubuntu 22.04",
            "storage_gb": 50,
            "ip_address": "192.168.1.13",
            "environment_id": "env-1"
        },
        {
            "id": "vm-5",
            "name": "backup-server",
            "status": "Stopped",
            "cpu": 2,
            "memory_gb": 4,
            "os": "CentOS 8",
            "storage_gb": 200,
            "ip_address": "192.168.1.14",
            "environment_id": "env-1"
        }
    ],
    "env-2": [
        {
            "id": "vm-6",
            "name": "dev-web-01",
            "status": "Running",
            "cpu": 2,
            "memory_gb": 8,
            "os": "Ubuntu 22.04",
            "storage_gb": 50,
            "ip_address": "192.168.2.10",
            "environment_id": "env-2"
        },
        {
            "id": "vm-7",
            "name": "dev-db-01",
            "status": "Running",
            "cpu": 4,
            "memory_gb": 16,
            "os": "Red Hat Enterprise Linux 8",
            "storage_gb": 100,
            "ip_address": "192.168.2.11",
            "environment_id": "env-2"
        },
        {
            "id": "vm-8",
            "name": "dev-test-01",
            "status": "Stopped",
            "cpu": 2,
            "memory_gb": 4,
            "os": "CentOS 8",
            "storage_gb": 30,
            "ip_address": "192.168.2.12",
            "environment_id": "env-2"
        }
    ],
    "env-3": [
        {
            "id": "vm-9",
            "name": "staging-web-01",
            "status": "Running",
            "cpu": 4,
            "memory_gb": 12,
            "os": "Red Hat Enterprise Linux 8",
            "storage_gb": 80,
            "ip_address": "192.168.3.10",
            "environment_id": "env-3"
        },
        {
            "id": "vm-10",
            "name": "staging-app-01",
            "status": "Running",
            "cpu": 4,
            "memory_gb": 16,
            "os": "Ubuntu 22.04",
            "storage_gb": 100,
            "ip_address": "192.168.3.11",
            "environment_id": "env-3"
        }
    ]
}

# ==================== VCENTER INTEGRATION ====================

def get_vcenter_environments():
    return MOCK_ENVIRONMENTS

def get_vcenter_vms(environment_id: str):
    return MOCK_VMS.get(environment_id, [])

# ==================== ANSIBLE PLAYBOOK EXECUTION ====================

class AnsibleExecutor:
    def __init__(self):
        self.ansible_host = os.environ.get('ANSIBLE_HOST', 'ansible-control.example.com')
        self.ansible_user = os.environ.get('ANSIBLE_USER', 'ansible')
        self.playbook_path = os.environ.get('ANSIBLE_PLAYBOOK_PATH', '/opt/ansible/playbooks')
    
    async def execute_playbook(self, playbook_name: str, extra_vars: Dict[str, Any]) -> Dict[str, Any]:
        try:
            extra_vars_json = json.dumps(extra_vars)
            command = [
                'ssh',
                f'{self.ansible_user}@{self.ansible_host}',
                f'ansible-playbook {self.playbook_path}/{playbook_name}',
                f'--extra-vars \'{extra_vars_json}\'',
                '--inventory', f'{self.playbook_path}/inventory',
                '-v'
            ]
            
            logger.info(f"Executing Ansible playbook: {playbook_name}")
            
            process = await asyncio.create_subprocess_exec(
                *command,
                stdout=asyncio.subprocess.PIPE,
                stderr=asyncio.subprocess.PIPE
            )
            
            stdout, stderr = await process.communicate()
            stdout_str = stdout.decode('utf-8') if stdout else ''
            stderr_str = stderr.decode('utf-8') if stderr else ''
            
            if process.returncode == 0:
                logger.info(f"Playbook {playbook_name} completed successfully")
                return {
                    'success': True,
                    'stdout': stdout_str,
                    'stderr': stderr_str,
                    'return_code': process.returncode
                }
            else:
                logger.error(f"Playbook {playbook_name} failed")
                return {
                    'success': False,
                    'stdout': stdout_str,
                    'stderr': stderr_str,
                    'return_code': process.returncode,
                    'error': f"Playbook execution failed"
                }
        except Exception as e:
            logger.error(f"Error executing playbook: {str(e)}")
            return {'success': False, 'error': str(e)}
    
    async def run_pre_migration(self, vm_names: List[str]) -> Dict[str, Any]:
        return await self.execute_playbook('pre_migration.yml', {'vm_names': vm_names})
    
    async def run_migration(self, vm_names: List[str]) -> Dict[str, Any]:
        return await self.execute_playbook('migration.yml', {'vm_names': vm_names})
    
    async def run_post_migration(self, vm_names: List[str]) -> Dict[str, Any]:
        return await self.execute_playbook('post_migration.yml', {'vm_names': vm_names})

ansible_executor = AnsibleExecutor()

# ==================== OPENSHIFT API INTEGRATION ====================

class OpenShiftClient:
    def __init__(self):
        self.api_url = os.environ.get('OPENSHIFT_API_URL', 'https://api.openshift.example.com')
        self.token = os.environ.get('OPENSHIFT_TOKEN', '')
    
    async def create_vm(self, vm_data: Dict[str, Any]) -> Dict[str, Any]:
        logger.info(f"[MOCKED] Creating VM in OpenShift: {vm_data.get('name')}")
        await asyncio.sleep(1)
        return {
            'success': True,
            'vm_name': vm_data.get('name'),
            'openshift_vm_id': f"ocp-vm-{uuid.uuid4()}",
            'status': 'Created'
        }
    
    async def get_vm_status(self, vm_name: str) -> Dict[str, Any]:
        logger.info(f"[MOCKED] Getting VM status: {vm_name}")
        await asyncio.sleep(0.5)
        return {'success': True, 'vm_name': vm_name, 'status': 'Running'}

openshift_client = OpenShiftClient()

# ==================== MIGRATION TASK ====================

async def execute_migration_task(task_id: str, vm_names: List[str]):
    try:
        await db.migration_tasks.update_one(
            {'id': task_id},
            {'$set': {'status': 'pre_migration', 'updated_at': datetime.now(timezone.utc).isoformat()},
            '$push': {'logs': f'{datetime.now(timezone.utc).isoformat()}: Starting pre-migration tasks'}}
        )
        
        pre_result = await ansible_executor.run_pre_migration(vm_names)
        if not pre_result.get('success'):
            raise Exception(f"Pre-migration failed: {pre_result.get('error')}")
        
        await db.migration_tasks.update_one(
            {'id': task_id},
            {'$set': {'pre_migration_status': 'completed', 'status': 'migrating', 'updated_at': datetime.now(timezone.utc).isoformat()},
            '$push': {'logs': f'{datetime.now(timezone.utc).isoformat()}: Pre-migration completed, starting migration'}}
        )
        
        migration_result = await ansible_executor.run_migration(vm_names)
        if not migration_result.get('success'):
            raise Exception(f"Migration failed: {migration_result.get('error')}")
        
        await db.migration_tasks.update_one(
            {'id': task_id},
            {'$set': {'migration_status': 'completed', 'status': 'post_migration', 'updated_at': datetime.now(timezone.utc).isoformat()},
            '$push': {'logs': f'{datetime.now(timezone.utc).isoformat()}: Migration completed, starting post-migration'}}
        )
        
        post_result = await ansible_executor.run_post_migration(vm_names)
        if not post_result.get('success'):
            raise Exception(f"Post-migration failed: {post_result.get('error')}")
        
        await db.migration_tasks.update_one(
            {'id': task_id},
            {'$set': {'status': 'completed', 'post_migration_status': 'completed', 'updated_at': datetime.now(timezone.utc).isoformat()},
            '$push': {'logs': f'{datetime.now(timezone.utc).isoformat()}: Migration completed successfully'}}
        )
        
        logger.info(f"Task {task_id}: Migration completed")
    except Exception as e:
        logger.error(f"Task {task_id}: Failed - {str(e)}")
        await db.migration_tasks.update_one(
            {'id': task_id},
            {'$set': {'status': 'failed', 'error_message': str(e), 'updated_at': datetime.now(timezone.utc).isoformat()},
            '$push': {'logs': f'{datetime.now(timezone.utc).isoformat()}: ERROR - {str(e)}'}}
        )

# ==================== AUTHENTICATION ROUTES ====================

@api_router.post("/auth/register", response_model=User)
async def register(user_data: UserCreate):
    existing_user = await db.users.find_one({"username": user_data.username})
    if existing_user:
        raise HTTPException(status_code=400, detail="Username already exists")
    
    hashed_password = get_password_hash(user_data.password)
    user = UserInDB(
        username=user_data.username,
        email=user_data.email,
        full_name=user_data.full_name,
        role=user_data.role,
        hashed_password=hashed_password
    )
    
    await db.users.insert_one(user.dict())
    return User(**user.dict())

@api_router.post("/auth/login", response_model=Token)
async def login(user_data: UserLogin):
    user_dict = await db.users.find_one({"username": user_data.username})
    if not user_dict:
        raise HTTPException(status_code=401, detail="Incorrect username or password")
    
    user_in_db = UserInDB(**user_dict)
    if not verify_password(user_data.password, user_in_db.hashed_password):
        raise HTTPException(status_code=401, detail="Incorrect username or password")
    
    access_token = create_access_token(data={"sub": user_in_db.username})
    user = User(**user_dict)
    
    return Token(access_token=access_token, token_type="bearer", user=user)

@api_router.get("/auth/me", response_model=User)
async def get_me(current_user: User = Depends(get_current_user)):
    return current_user

# ==================== SETTINGS ROUTES ====================

@api_router.get("/settings/vcenter", response_model=List[VCenterConfig])
async def get_vcenter_configs(current_user: User = Depends(get_current_user)):
    """Get all vCenter configurations"""
    configs = await db.vcenter_configs.find().to_list(100)
    if not configs:
        # Return mock data if no configs exist
        return [VCenterConfig(**env) for env in MOCK_ENVIRONMENTS]
    return [VCenterConfig(**config) for config in configs]

@api_router.post("/settings/vcenter", response_model=VCenterConfig)
async def create_vcenter_config(config: VCenterConfigCreate, current_user: User = Depends(get_current_admin)):
    """Create new vCenter configuration (Admin only)"""
    new_config = VCenterConfig(**config.dict())
    await db.vcenter_configs.insert_one(new_config.dict())
    logger.info(f"vCenter config created: {new_config.name} by {current_user.username}")
    return new_config

@api_router.put("/settings/vcenter/{config_id}", response_model=VCenterConfig)
async def update_vcenter_config(
    config_id: str,
    config: VCenterConfigCreate,
    current_user: User = Depends(get_current_admin)
):
    """Update vCenter configuration (Admin only)"""
    existing = await db.vcenter_configs.find_one({"id": config_id})
    if not existing:
        raise HTTPException(status_code=404, detail="Configuration not found")
    
    updated_config = VCenterConfig(
        id=config_id,
        **config.dict(),
        created_at=existing.get("created_at", datetime.now(timezone.utc).isoformat())
    )
    
    await db.vcenter_configs.update_one(
        {"id": config_id},
        {"$set": updated_config.dict()}
    )
    
    logger.info(f"vCenter config updated: {config_id} by {current_user.username}")
    return updated_config

@api_router.delete("/settings/vcenter/{config_id}")
async def delete_vcenter_config(config_id: str, current_user: User = Depends(get_current_admin)):
    """Delete vCenter configuration (Admin only)"""
    result = await db.vcenter_configs.delete_one({"id": config_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Configuration not found")
    
    logger.info(f"vCenter config deleted: {config_id} by {current_user.username}")
    return {"success": True, "message": "Configuration deleted"}

@api_router.get("/settings/openshift", response_model=OpenShiftConfig)
async def get_openshift_config(current_user: User = Depends(get_current_user)):
    """Get OpenShift configuration"""
    config = await db.openshift_config.find_one({"id": "openshift_config"})
    if not config:
        # Return default config
        return OpenShiftConfig(
            api_url=os.environ.get('OPENSHIFT_API_URL', 'https://api.openshift.example.com'),
            token=os.environ.get('OPENSHIFT_TOKEN', ''),
            namespace='default',
            verify_ssl=False
        )
    return OpenShiftConfig(**config)

@api_router.put("/settings/openshift", response_model=OpenShiftConfig)
async def update_openshift_config(
    config: OpenShiftConfigUpdate,
    current_user: User = Depends(get_current_admin)
):
    """Update OpenShift configuration (Admin only)"""
    updated_config = OpenShiftConfig(**config.dict())
    
    await db.openshift_config.update_one(
        {"id": "openshift_config"},
        {"$set": updated_config.dict()},
        upsert=True
    )
    
    logger.info(f"OpenShift config updated by {current_user.username}")
    return updated_config

@api_router.get("/settings/ansible", response_model=AnsibleConfig)
async def get_ansible_config(current_user: User = Depends(get_current_user)):
    """Get Ansible configuration"""
    config = await db.ansible_config.find_one({"id": "ansible_config"})
    if not config:
        return AnsibleConfig(
            host=os.environ.get('ANSIBLE_HOST', 'ansible-control.example.com'),
            username=os.environ.get('ANSIBLE_USER', 'ansible'),
            playbook_path=os.environ.get('ANSIBLE_PLAYBOOK_PATH', '/opt/ansible/playbooks'),
            ssh_key_path=None
        )
    return AnsibleConfig(**config)

@api_router.put("/settings/ansible", response_model=AnsibleConfig)
async def update_ansible_config(
    config: AnsibleConfigUpdate,
    current_user: User = Depends(get_current_admin)
):
    """Update Ansible configuration (Admin only)"""
    updated_config = AnsibleConfig(**config.dict())
    
    await db.ansible_config.update_one(
        {"id": "ansible_config"},
        {"$set": updated_config.dict()},
        upsert=True
    )
    
    logger.info(f"Ansible config updated by {current_user.username}")
    return updated_config

# ==================== API ROUTES ====================

@api_router.get("/")
async def root():
    return {"message": "VMware to OpenShift Migration Center API"}

@api_router.get("/environments", response_model=List[Environment])
async def get_environments(current_user: User = Depends(get_current_user)):
    # Try to get from database first
    configs = await db.vcenter_configs.find().to_list(100)
    if configs:
        environments = [
            {
                "id": config["id"],
                "name": config["name"],
                "vcenter_host": config["vcenter_host"],
                "description": config.get("description")
            }
            for config in configs
        ]
    else:
        # Fallback to mock data
        environments = get_vcenter_environments()
    
    return [Environment(**env) for env in environments]

@api_router.get("/vms", response_model=List[VM])
async def get_vms(environment_id: str, current_user: User = Depends(get_current_user)):
    vms = get_vcenter_vms(environment_id)
    return [VM(**vm) for vm in vms]

@api_router.post("/migrate")
async def start_migration(
    request: MigrationRequest,
    background_tasks: BackgroundTasks,
    current_user: User = Depends(get_current_user)
):
    try:
        vms = get_vcenter_vms(request.environment_id)
        selected_vms = [vm for vm in vms if vm['id'] in request.vm_ids]
        
        if not selected_vms:
            raise HTTPException(status_code=404, detail="No VMs found")
        
        vm_names = [vm['name'] for vm in selected_vms]
        
        task = MigrationTask(
            vm_ids=request.vm_ids,
            vm_names=vm_names,
            environment_id=request.environment_id,
            status='pending',
            created_at=datetime.now(timezone.utc).isoformat(),
            updated_at=datetime.now(timezone.utc).isoformat(),
            created_by=current_user.username,
            logs=[f'{datetime.now(timezone.utc).isoformat()}: Migration task created by {current_user.username}']
        )
        
        await db.migration_tasks.insert_one(task.dict())
        background_tasks.add_task(execute_migration_task, task.id, vm_names)
        
        logger.info(f"Migration task {task.id} started by {current_user.username}")
        
        return {
            'success': True,
            'task_id': task.id,
            'message': f'Migration started for {len(vm_names)} VM(s)',
            'vm_names': vm_names
        }
    except Exception as e:
        logger.error(f"Error starting migration: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@api_router.get("/migration-status/{task_id}", response_model=MigrationTask)
async def get_migration_status(task_id: str, current_user: User = Depends(get_current_user)):
    task = await db.migration_tasks.find_one({'id': task_id})
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    
    # Users can only see their own tasks unless they're admin
    if current_user.role != 'admin' and task.get('created_by') != current_user.username:
        raise HTTPException(status_code=403, detail="Access denied")
    
    return MigrationTask(**task)

@api_router.get("/migration-tasks", response_model=List[MigrationTask])
async def get_migration_tasks(current_user: User = Depends(get_current_user)):
    # Admin sees all tasks, regular users see only their own
    if current_user.role == 'admin':
        tasks = await db.migration_tasks.find().sort('created_at', -1).to_list(100)
    else:
        tasks = await db.migration_tasks.find({'created_by': current_user.username}).sort('created_at', -1).to_list(100)
    
    return [MigrationTask(**task) for task in tasks]

# ==================== ADMIN ROUTES ====================

@api_router.get("/admin/users", response_model=List[User])
async def get_all_users(current_user: User = Depends(get_current_admin)):
    users = await db.users.find().to_list(100)
    return [User(**user) for user in users]

# Include router
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

# ==================== STARTUP ====================

@app.on_event("startup")
async def startup_db():
    # Create default users if they don't exist
    admin_exists = await db.users.find_one({"username": "admin"})
    if not admin_exists:
        admin = UserInDB(
            username="admin",
            email="admin@example.com",
            full_name="Administrator",
            role="admin",
            hashed_password=get_password_hash("admin123")
        )
        await db.users.insert_one(admin.dict())
        logger.info("Default admin user created (username: admin, password: admin123)")
    
    user_exists = await db.users.find_one({"username": "user"})
    if not user_exists:
        user = UserInDB(
            username="user",
            email="user@example.com",
            full_name="Regular User",
            role="user",
            hashed_password=get_password_hash("user123")
        )
        await db.users.insert_one(user.dict())
        logger.info("Default user created (username: user, password: user123)")

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()

