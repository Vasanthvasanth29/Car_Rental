const auth = (req, res, next) => {
    // Get tenant_id from header
    let tenantId = req.headers['x-tenant-id'];

    // Handle "null" string from localStorage or missing tenant
    if (!tenantId || tenantId === 'null' || tenantId === 'undefined') {
        // Default to tenant 1 so admin accounts without a tenant can still view/add data
        tenantId = 1;
    }

    // Store tenant_id in request
    req.tenant_id = tenantId;
    next();
};

module.exports = { auth };