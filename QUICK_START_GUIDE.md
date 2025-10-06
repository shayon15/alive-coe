# VMware to OpenShift Migration Center - Quick Start Guide

## 🎉 Your Application is Ready!

Your VMware to OpenShift Migration Center is now live and functional. This guide will help you get started quickly.

## 📱 Access Your Application

**Dashboard URL**: https://migration-center.preview.emergentagent.com

## ✨ What's Been Built

### Core Features
✅ **Multi-Environment Support** - Switch between Production, Development, and Staging vCenter environments  
✅ **VM Discovery & Listing** - View all VMs with detailed information (CPU, Memory, Storage, OS, IP)  
✅ **Batch Migration** - Select multiple VMs and migrate them together  
✅ **Automated Pipeline** - Pre-migration, Migration, and Post-migration tasks via Ansible  
✅ **Real-Time Tracking** - Monitor migration progress with live status updates  
✅ **Task History** - View all past migrations in the sidebar  
✅ **Detailed Logging** - Access comprehensive logs for each migration task  

### Current Setup (Demo Mode)
- **vCenter Integration**: Using mock data (3 environments with sample VMs)
- **Ansible Execution**: Code ready for real playbook execution
- **OpenShift API**: Integration code ready with mocked responses

## 🚀 How to Use

### 1. View Virtual Machines
1. Open the dashboard
2. Select a vCenter environment from the dropdown (Production, Development, or Staging)
3. View the list of VMs with their specs

### 2. Start a Migration
1. Select VMs by checking the boxes next to them
2. Click the "Migrate Selected" button
3. A dialog will open showing migration progress
4. The task will appear in the "Recent Migrations" sidebar

### 3. Monitor Progress
1. Click on any task in the "Recent Migrations" sidebar
2. View the migration pipeline status:
   - Pre-Migration Tasks
   - Migration
   - Post-Migration Tasks
3. Check detailed logs in the task dialog

## 🔧 Integration with Your Real Environment

The application is structured to easily integrate with your actual infrastructure:

### Step 1: vCenter Integration

**Location**: `/app/backend/server.py` (lines 147-199)

Replace the mock functions with real vCenter API calls:
```python
from pyVim.connect import SmartConnect
# Add your vCenter connection code
```

**Instructions**: See `/app/MIGRATION_CENTER_README.md` section "1. VMware vCenter Integration"

### Step 2: Ansible Configuration

**Location**: `/app/backend/.env`

Update these variables to point to your Ansible control machine:
```bash
ANSIBLE_HOST="your-ansible-server.example.com"
ANSIBLE_USER="ansible"
ANSIBLE_PLAYBOOK_PATH="/opt/ansible/playbooks"
```

**Example Playbooks**: Available in `/app/ansible_playbooks_examples/`
- `pre_migration.yml` - Pre-migration tasks
- `migration.yml` - Main migration process
- `post_migration.yml` - Post-migration validation

Copy these to your Ansible control machine:
```bash
scp -r /app/ansible_playbooks_examples/* ansible@your-server:/opt/ansible/playbooks/
```

### Step 3: OpenShift Integration

**Location**: `/app/backend/.env`

Update OpenShift configuration:
```bash
OPENSHIFT_API_URL="https://api.your-openshift.com:6443"
OPENSHIFT_TOKEN="your-openshift-token"
```

**Code Location**: `/app/backend/server.py` (lines 355-391)

The OpenShiftClient class is ready - just uncomment the real API calls.

## 📁 Important Files

### Backend
- `/app/backend/server.py` - Main backend API with all endpoints
- `/app/backend/.env` - Configuration file
- `/app/backend/requirements.txt` - Python dependencies

### Frontend
- `/app/frontend/src/App.js` - React application
- `/app/frontend/src/App.css` - Styles
- `/app/frontend/.env` - Frontend configuration

### Documentation
- `/app/MIGRATION_CENTER_README.md` - Comprehensive integration guide
- `/app/ansible_playbooks_examples/` - Example Ansible playbooks
- `/app/QUICK_START_GUIDE.md` - This file

## 🧪 Testing the Application

### Test Backend APIs
```bash
# Get environments
curl https://migration-center.preview.emergentagent.com/api/environments

# Get VMs from Production environment
curl "https://migration-center.preview.emergentagent.com/api/vms?environment_id=env-1"

# Start migration (replace vm-1, vm-2 with actual VM IDs)
curl -X POST https://migration-center.preview.emergentagent.com/api/migrate \
  -H "Content-Type: application/json" \
  -d '{
    "vm_ids": ["vm-1", "vm-2"],
    "environment_id": "env-1"
  }'
```

### View Logs
```bash
# Backend logs
tail -f /var/log/supervisor/backend.out.log

# Frontend logs
tail -f /var/log/supervisor/frontend.out.log
```

### Restart Services
```bash
# Restart all services
sudo supervisorctl restart all

# Restart specific service
sudo supervisorctl restart backend
sudo supervisorctl restart frontend
```

## 🎯 Next Steps to Production

### Phase 1: Core Integration (Week 1-2)
1. [ ] Replace mock vCenter data with real API integration
2. [ ] Set up Ansible control machine
3. [ ] Deploy example playbooks and customize for your needs
4. [ ] Test with 1-2 non-critical VMs

### Phase 2: OpenShift Integration (Week 2-3)
1. [ ] Configure OpenShift API credentials
2. [ ] Test VirtualMachine creation
3. [ ] Validate networking and storage
4. [ ] Test complete migration pipeline

### Phase 3: Production Readiness (Week 3-4)
1. [ ] Add authentication (JWT/OAuth)
2. [ ] Implement role-based access control
3. [ ] Set up monitoring and alerting
4. [ ] Create rollback procedures
5. [ ] Document runbooks

### Phase 4: Enhancement (Week 4+)
1. [ ] Add migration scheduling
2. [ ] Implement batch job processing
3. [ ] Create migration templates
4. [ ] Add cost estimation
5. [ ] Build reporting dashboard

## 🔒 Security Considerations

Before going to production:
- [ ] Enable SSL/TLS verification
- [ ] Use secrets management (Vault, AWS Secrets Manager)
- [ ] Implement API authentication
- [ ] Set up firewall rules
- [ ] Use SSH keys (no passwords)
- [ ] Enable audit logging

## 📊 Architecture Overview

```
┌─────────────────┐
│  React Frontend │  (Port 3000)
│   Dashboard UI  │
└────────┬────────┘
         │ HTTPS
         ▼
┌─────────────────┐
│  FastAPI Backend│  (Port 8001)
│   REST API      │
└────────┬────────┘
         │
    ┌────┼────┬──────────┐
    ▼    ▼    ▼          ▼
┌────┐ ┌────┐ ┌────┐ ┌─────────┐
│vCtr│ │Ansb│ │OpSh│ │ MongoDB │
└────┘ └────┘ └────┘ └─────────┘
```

## 💡 Pro Tips

1. **Start Small**: Test with development environment first
2. **Snapshot Everything**: Always create snapshots before migration
3. **Monitor Closely**: Watch the first few migrations closely
4. **Plan Maintenance Window**: Schedule migrations during low-traffic periods
5. **Keep Original VMs**: Don't delete source VMs immediately after migration
6. **Document Everything**: Keep detailed logs of each migration

## 🐛 Troubleshooting

### Issue: Migration task stuck
**Solution**: Check backend logs for errors
```bash
tail -f /var/log/supervisor/backend.out.log
```

### Issue: Can't connect to Ansible
**Solution**: Test SSH connection
```bash
ssh ansible@your-ansible-host "ansible --version"
```

### Issue: OpenShift API errors
**Solution**: Verify token
```bash
oc whoami --show-token
```

## 📚 Additional Resources

- **VMware API**: https://developer.vmware.com/apis/vsphere-automation/
- **Ansible**: https://docs.ansible.com/
- **OpenShift Virtualization**: https://docs.openshift.com/container-platform/latest/virt/
- **KubeVirt**: https://kubevirt.io/

## 🎓 Training Materials

All example playbooks are heavily commented and include:
- Real-world code examples
- Best practices
- Common pitfalls to avoid
- Testing procedures

Location: `/app/ansible_playbooks_examples/`

## 🤝 Need Help?

1. Review the comprehensive guide: `/app/MIGRATION_CENTER_README.md`
2. Check example playbooks: `/app/ansible_playbooks_examples/`
3. Review backend code comments in `/app/backend/server.py`

## ✅ Verification Checklist

Before going live:
- [ ] vCenter connectivity tested
- [ ] Ansible playbooks customized and tested
- [ ] OpenShift API connection verified
- [ ] Test migration completed successfully
- [ ] Rollback procedure documented
- [ ] Monitoring set up
- [ ] Security hardening applied
- [ ] Team trained on the tool

---

**Built with**: FastAPI, React, MongoDB, Ansible, OpenShift Virtualization

**Version**: 1.0.0

**Last Updated**: October 2025
