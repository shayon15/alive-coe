from fastapi import FastAPI, APIRouter, HTTPException, BackgroundTasks
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any
import uuid
from datetime import datetime, timezone
import asyncio
import subprocess
import json

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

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
    status: str  # pending, pre_migration, migrating, post_migration, completed, failed
    created_at: str
    updated_at: str
    pre_migration_status: Optional[str] = None
    migration_status: Optional[str] = None
    post_migration_status: Optional[str] = None
    error_message: Optional[str] = None
    logs: List[str] = Field(default_factory=list)

class MigrationRequest(BaseModel):
    vm_ids: List[str]
    environment_id: str

# ==================== MOCK DATA ====================
# This section contains mock data for vCenter environments and VMs
# Replace with actual vCenter API calls when ready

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
        }
    ],
    "env-2": [
        {
            "id": "vm-5",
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
            "id": "vm-6",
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
            "id": "vm-7",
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
            "id": "vm-8",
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
            "id": "vm-9",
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
# TODO: Replace these functions with actual vCenter API calls

def get_vcenter_environments():
    """
    Mock function to get vCenter environments.
    
    TO REPLACE WITH REAL IMPLEMENTATION:
    1. Install pyVmomi: pip install pyvmomi
    2. Import: from pyVim.connect import SmartConnect, Disconnect
    3. Connect to vCenter with credentials
    4. Retrieve datacenter/cluster information
    
    Example real implementation:
    from pyVim.connect import SmartConnect
    import ssl
    
    context = ssl.SSLContext(ssl.PROTOCOL_TLSv1_2)
    context.verify_mode = ssl.CERT_NONE
    
    si = SmartConnect(
        host=vcenter_host,
        user=vcenter_user,
        pwd=vcenter_password,
        sslContext=context
    )
    """
    return MOCK_ENVIRONMENTS

def get_vcenter_vms(environment_id: str):
    """
    Mock function to get VMs from a vCenter environment.
    
    TO REPLACE WITH REAL IMPLEMENTATION:
    Use pyVmomi to query VMs from vCenter:
    
    from pyVmomi import vim
    
    content = si.RetrieveContent()
    container = content.viewManager.CreateContainerView(
        content.rootFolder, [vim.VirtualMachine], True
    )
    
    for vm in container.view:
        vm_data = {
            'name': vm.name,
            'status': vm.runtime.powerState,
            'cpu': vm.config.hardware.numCPU,
            'memory_gb': vm.config.hardware.memoryMB / 1024,
            'os': vm.config.guestFullName,
            'ip_address': vm.guest.ipAddress
        }
    """
    return MOCK_VMS.get(environment_id, [])

# ==================== ANSIBLE PLAYBOOK EXECUTION ====================

class AnsibleExecutor:
    """
    Handles execution of Ansible playbooks for migration tasks.
    
    Configuration:
    - Set ANSIBLE_HOST in .env to point to your Ansible control machine
    - Set ANSIBLE_USER and ANSIBLE_SSH_KEY if needed
    - Playbooks should be accessible on the remote machine
    """
    
    def __init__(self):
        self.ansible_host = os.environ.get('ANSIBLE_HOST', 'ansible-control.example.com')
        self.ansible_user = os.environ.get('ANSIBLE_USER', 'ansible')
        self.playbook_path = os.environ.get('ANSIBLE_PLAYBOOK_PATH', '/opt/ansible/playbooks')
    
    async def execute_playbook(self, playbook_name: str, extra_vars: Dict[str, Any]) -> Dict[str, Any]:
        """
        Execute an Ansible playbook on the remote Ansible control machine.
        
        Args:
            playbook_name: Name of the playbook file (e.g., 'pre_migration.yml')
            extra_vars: Dictionary of extra variables to pass to the playbook
        
        Returns:
            Dictionary with execution results
        """
        try:
            # Convert extra_vars to JSON string
            extra_vars_json = json.dumps(extra_vars)
            
            # Build the ansible-playbook command
            # This uses SSH to execute on remote machine
            command = [
                'ssh',
                f'{self.ansible_user}@{self.ansible_host}',
                f'ansible-playbook {self.playbook_path}/{playbook_name}',
                f'--extra-vars \'{extra_vars_json}\'',
                '--inventory', f'{self.playbook_path}/inventory',
                '-v'  # Verbose output
            ]
            
            logger.info(f"Executing Ansible playbook: {playbook_name}")
            logger.info(f"Command: {' '.join(command)}")
            
            # Execute the command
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
                logger.error(f"Playbook {playbook_name} failed with return code {process.returncode}")
                return {
                    'success': False,
                    'stdout': stdout_str,
                    'stderr': stderr_str,
                    'return_code': process.returncode,
                    'error': f"Playbook execution failed with return code {process.returncode}"
                }
                
        except Exception as e:
            logger.error(f"Error executing playbook {playbook_name}: {str(e)}")
            return {
                'success': False,
                'error': str(e)
            }
    
    async def run_pre_migration(self, vm_names: List[str]) -> Dict[str, Any]:
        """Execute pre-migration playbook"""
        return await self.execute_playbook(
            'pre_migration.yml',
            {'vm_names': vm_names, 'task_type': 'pre_migration'}
        )
    
    async def run_migration(self, vm_names: List[str]) -> Dict[str, Any]:
        """Execute main migration playbook"""
        return await self.execute_playbook(
            'migration.yml',
            {'vm_names': vm_names, 'task_type': 'migration'}
        )
    
    async def run_post_migration(self, vm_names: List[str]) -> Dict[str, Any]:
        """Execute post-migration playbook"""
        return await self.execute_playbook(
            'post_migration.yml',
            {'vm_names': vm_names, 'task_type': 'post_migration'}
        )

ansible_executor = AnsibleExecutor()

# ==================== OPENSHIFT API INTEGRATION ====================

class OpenShiftClient:
    """
    Handles integration with OpenShift Virtualization API.
    
    Configuration:
    - Set OPENSHIFT_API_URL in .env
    - Set OPENSHIFT_TOKEN for authentication
    """
    
    def __init__(self):
        self.api_url = os.environ.get('OPENSHIFT_API_URL', 'https://api.openshift.example.com')
        self.token = os.environ.get('OPENSHIFT_TOKEN', '')
    
    async def create_vm(self, vm_data: Dict[str, Any]) -> Dict[str, Any]:
        """
        Create a VM in OpenShift Virtualization.
        
        MOCKED FOR NOW - Replace with actual OpenShift API calls.
        
        TO REPLACE WITH REAL IMPLEMENTATION:
        1. Install kubernetes client: pip install kubernetes
        2. Import: from kubernetes import client, config
        3. Use OpenShift API to create VirtualMachine resources
        
        Example real implementation:
        from kubernetes import client as k8s_client
        
        api_instance = k8s_client.CustomObjectsApi()
        vm_manifest = {
            'apiVersion': 'kubevirt.io/v1',
            'kind': 'VirtualMachine',
            'metadata': {'name': vm_data['name']},
            'spec': {...}
        }
        
        api_instance.create_namespaced_custom_object(
            group='kubevirt.io',
            version='v1',
            namespace='default',
            plural='virtualmachines',
            body=vm_manifest
        )
        """
        logger.info(f"[MOCKED] Creating VM in OpenShift: {vm_data.get('name')}")
        
        # Mock response
        await asyncio.sleep(1)  # Simulate API call
        
        return {
            'success': True,
            'vm_name': vm_data.get('name'),
            'openshift_vm_id': f"ocp-vm-{uuid.uuid4()}",
            'status': 'Created',
            'message': f"VM {vm_data.get('name')} created in OpenShift (MOCKED)"
        }
    
    async def get_vm_status(self, vm_name: str) -> Dict[str, Any]:
        """Get VM status from OpenShift (MOCKED)"""
        logger.info(f"[MOCKED] Getting VM status from OpenShift: {vm_name}")
        
        await asyncio.sleep(0.5)
        
        return {
            'success': True,
            'vm_name': vm_name,
            'status': 'Running',
            'phase': 'Running'
        }

openshift_client = OpenShiftClient()

# ==================== BACKGROUND MIGRATION TASK ====================

async def execute_migration_task(task_id: str, vm_names: List[str]):
    """
    Background task that executes the full migration pipeline:
    1. Pre-migration tasks (Ansible)
    2. Migration to OpenShift (Ansible + OpenShift API)
    3. Post-migration tasks (Ansible)
    """
    try:
        # Update task status
        await db.migration_tasks.update_one(
            {'id': task_id},
            {'$set': {
                'status': 'pre_migration',
                'updated_at': datetime.now(timezone.utc).isoformat()
            },
            '$push': {'logs': f'{datetime.now(timezone.utc).isoformat()}: Starting pre-migration tasks'}}
        )
        
        # Step 1: Pre-migration
        logger.info(f"Task {task_id}: Running pre-migration playbook")
        pre_result = await ansible_executor.run_pre_migration(vm_names)
        
        if not pre_result.get('success'):
            raise Exception(f"Pre-migration failed: {pre_result.get('error')}")
        
        await db.migration_tasks.update_one(
            {'id': task_id},
            {'$set': {
                'pre_migration_status': 'completed',
                'updated_at': datetime.now(timezone.utc).isoformat()
            },
            '$push': {'logs': f'{datetime.now(timezone.utc).isoformat()}: Pre-migration completed successfully'}}
        )
        
        # Step 2: Migration
        await db.migration_tasks.update_one(
            {'id': task_id},
            {'$set': {
                'status': 'migrating',
                'updated_at': datetime.now(timezone.utc).isoformat()
            },
            '$push': {'logs': f'{datetime.now(timezone.utc).isoformat()}: Starting migration tasks'}}
        )
        
        logger.info(f"Task {task_id}: Running migration playbook")
        migration_result = await ansible_executor.run_migration(vm_names)
        
        if not migration_result.get('success'):
            raise Exception(f"Migration failed: {migration_result.get('error')}")
        
        await db.migration_tasks.update_one(
            {'id': task_id},
            {'$set': {
                'migration_status': 'completed',
                'updated_at': datetime.now(timezone.utc).isoformat()
            },
            '$push': {'logs': f'{datetime.now(timezone.utc).isoformat()}: Migration completed successfully'}}
        )
        
        # Step 3: Post-migration
        await db.migration_tasks.update_one(
            {'id': task_id},
            {'$set': {
                'status': 'post_migration',
                'updated_at': datetime.now(timezone.utc).isoformat()
            },
            '$push': {'logs': f'{datetime.now(timezone.utc).isoformat()}: Starting post-migration tasks'}}
        )
        
        logger.info(f"Task {task_id}: Running post-migration playbook")
        post_result = await ansible_executor.run_post_migration(vm_names)
        
        if not post_result.get('success'):
            raise Exception(f"Post-migration failed: {post_result.get('error')}")
        
        # Mark as completed
        await db.migration_tasks.update_one(
            {'id': task_id},
            {'$set': {
                'status': 'completed',
                'post_migration_status': 'completed',
                'updated_at': datetime.now(timezone.utc).isoformat()
            },
            '$push': {'logs': f'{datetime.now(timezone.utc).isoformat()}: Migration pipeline completed successfully'}}
        )
        
        logger.info(f"Task {task_id}: Migration completed successfully")
        
    except Exception as e:
        logger.error(f"Task {task_id}: Migration failed with error: {str(e)}")
        await db.migration_tasks.update_one(
            {'id': task_id},
            {'$set': {
                'status': 'failed',
                'error_message': str(e),
                'updated_at': datetime.now(timezone.utc).isoformat()
            },
            '$push': {'logs': f'{datetime.now(timezone.utc).isoformat()}: ERROR - {str(e)}'}}
        )

# ==================== API ROUTES ====================

@api_router.get("/")
async def root():
    return {"message": "VMware to OpenShift Migration Center API"}

@api_router.get("/environments", response_model=List[Environment])
async def get_environments():
    """
    Get list of available vCenter environments.
    """
    environments = get_vcenter_environments()
    return [Environment(**env) for env in environments]

@api_router.get("/vms", response_model=List[VM])
async def get_vms(environment_id: str):
    """
    Get list of VMs from a specific vCenter environment.
    """
    vms = get_vcenter_vms(environment_id)
    return [VM(**vm) for vm in vms]

@api_router.post("/migrate")
async def start_migration(request: MigrationRequest, background_tasks: BackgroundTasks):
    """
    Start migration process for selected VMs.
    This triggers Ansible playbooks in the background.
    """
    try:
        # Get VM details
        vms = get_vcenter_vms(request.environment_id)
        selected_vms = [vm for vm in vms if vm['id'] in request.vm_ids]
        
        if not selected_vms:
            raise HTTPException(status_code=404, detail="No VMs found with provided IDs")
        
        vm_names = [vm['name'] for vm in selected_vms]
        
        # Create migration task
        task = MigrationTask(
            vm_ids=request.vm_ids,
            vm_names=vm_names,
            environment_id=request.environment_id,
            status='pending',
            created_at=datetime.now(timezone.utc).isoformat(),
            updated_at=datetime.now(timezone.utc).isoformat(),
            logs=[f'{datetime.now(timezone.utc).isoformat()}: Migration task created for VMs: {vm_names}']
        )
        
        # Save to database
        await db.migration_tasks.insert_one(task.dict())
        
        # Start background migration task
        background_tasks.add_task(execute_migration_task, task.id, vm_names)
        
        logger.info(f"Migration task {task.id} started for VMs: {vm_names}")
        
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
async def get_migration_status(task_id: str):
    """
    Get the status of a migration task.
    """
    task = await db.migration_tasks.find_one({'id': task_id})
    
    if not task:
        raise HTTPException(status_code=404, detail="Migration task not found")
    
    return MigrationTask(**task)

@api_router.get("/migration-tasks", response_model=List[MigrationTask])
async def get_migration_tasks():
    """
    Get all migration tasks.
    """
    tasks = await db.migration_tasks.find().sort('created_at', -1).to_list(100)
    return [MigrationTask(**task) for task in tasks]

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
