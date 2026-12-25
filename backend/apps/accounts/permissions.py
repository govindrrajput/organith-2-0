from rest_framework import permissions

from .models import RoleChoices


class HasRolePermission(permissions.BasePermission):
    allowed_roles = ()

    def has_permission(self, request, view):
        user = request.user
        if not user or not user.is_authenticated:
            return False
        if user.is_superuser:
            return True
        return user.role_code in self.allowed_roles


class IsAdminUserRole(HasRolePermission):
    allowed_roles = (RoleChoices.ADMIN,)


class IsStaffManagementRole(HasRolePermission):
    allowed_roles = (
        RoleChoices.ADMIN,
        RoleChoices.MANAGER,
        RoleChoices.INVENTORY_MANAGER,
        RoleChoices.ORDER_MANAGER,
    )


class IsInventoryManagerOrAdmin(HasRolePermission):
    allowed_roles = (RoleChoices.ADMIN, RoleChoices.MANAGER, RoleChoices.INVENTORY_MANAGER)


class IsOrderManagerOrAdmin(HasRolePermission):
    allowed_roles = (RoleChoices.ADMIN, RoleChoices.MANAGER, RoleChoices.ORDER_MANAGER)


class IsCatalogManagerOrAdmin(HasRolePermission):
    allowed_roles = (RoleChoices.ADMIN, RoleChoices.MANAGER)
