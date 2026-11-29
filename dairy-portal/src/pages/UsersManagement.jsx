import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Grid,
  Paper,
  MenuItem,
  Select,
  Snackbar,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from "@mui/material";

import PersonAddAlt1OutlinedIcon from "@mui/icons-material/PersonAddAlt1Outlined";

import { createUser, getUsers, updateUserRole } from "../services/userService";
import { ROLES, getRoleLabel } from "../auth/roleAccess";
import { getErrorMessage } from "../utils/errorMessage";
import { BRAND, labelSx, headCellSx, bodyCellSx } from "../components/common/uiTokens";
import {
  PageHeader,
  CardHeader,
  TableHeader,
  TableStateRow,
  FilterSelect,
  FilterToolbar,
  OptionTiles,
  StatusPill,
  FormFooter,
  SubmitButton,
  SearchBox,
  LoadMore,
} from "../components/common/DetailDialogParts";

const initialForm = { name: "", email: "", password: "", role: "OPERATOR" };
const ASSIGNABLE_ROLES = ROLES.filter((role) => ["ADMIN", "OPERATOR"].includes(role.value));
const PAGE_SIZE = 10;
const STATUS_OPTIONS = ["Active", "Inactive"];

const getUserId = (user) => user._id || user.id;
const roleTone = (role) => (String(role).toUpperCase() === "ADMIN" ? "indigo" : "blue");

const inputSx = { "& input": { fontSize: "13px" } };

function UserAvatar({ name }) {
  const initials = String(name || "?")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
  return (
    <Box
      sx={{
        width: 30,
        height: 30,
        borderRadius: "50%",
        bgcolor: "#DBEAFE",
        color: BRAND.main,
        fontSize: "12px",
        fontWeight: 700,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        flexShrink: 0,
      }}
    >
      {initials || "?"}
    </Box>
  );
}

export default function UsersManagement() {
  const queryClient = useQueryClient();
  const [formData, setFormData] = useState(initialForm);
  const [selectedRoles, setSelectedRoles] = useState({});
  const [feedback, setFeedback] = useState(null);
  const [roleFilter, setRoleFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [search, setSearch] = useState("");
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  const usersQuery = useQuery({
    queryKey: ["users"],
    queryFn: getUsers,
  });
  const users = useMemo(() => usersQuery.data || [], [usersQuery.data]);

  const filteredUsers = useMemo(() => {
    const term = search.trim().toLowerCase();
    return users.filter(
      (u) =>
        (!roleFilter || String(u.role).toUpperCase() === roleFilter) &&
        (!statusFilter || (u.isActive === false ? "Inactive" : "Active") === statusFilter) &&
        (!term ||
          String(u.name || "").toLowerCase().includes(term) ||
          String(u.email || "").toLowerCase().includes(term))
    );
  }, [users, roleFilter, statusFilter, search]);
  const visibleUsers = filteredUsers.slice(0, visibleCount);
  const resetPaging = () => setVisibleCount(PAGE_SIZE);
  const activeFilterCount = [roleFilter, statusFilter, search.trim()].filter(Boolean).length;
  const clearFilters = () => {
    setRoleFilter("");
    setStatusFilter("");
    setSearch("");
    resetPaging();
  };

  const createUserMutation = useMutation({
    mutationFn: createUser,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["users"] });
      setFormData(initialForm);
      setFeedback({ severity: "success", message: "User account created." });
    },
    onError: (error) => {
      setFeedback({
        severity: "error",
        message: getErrorMessage(error, "Could not create the user."),
      });
    },
  });

  const updateRoleMutation = useMutation({
    mutationFn: updateUserRole,
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ["users"] });
      setSelectedRoles((current) => {
        const next = { ...current };
        delete next[variables.userId];
        return next;
      });
      setFeedback({ severity: "success", message: "User role updated." });
    },
    onError: (error) => {
      setFeedback({
        severity: "error",
        message: getErrorMessage(error, "Could not update the user role."),
      });
    },
  });

  const updateField = (field) => (event) =>
    setFormData((current) => ({ ...current, [field]: event.target.value }));

  const handleSubmit = (event) => {
    event.preventDefault();
    createUserMutation.mutate({
      name: formData.name.trim(),
      email: formData.email.trim(),
      password: formData.password,
      role: formData.role,
    });
  };

  return (
    <Box sx={{ width: "100%", maxWidth: 1160, mx: "auto", p: { xs: 1, md: 2 } }}>
      <PageHeader
        title="User Management"
        subtitle="Create accounts, review role requests, and assign authorized roles."
      />

      {usersQuery.isError && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {getErrorMessage(usersQuery.error, "Could not load users.")}
        </Alert>
      )}

      {/* Form Card: Create a User */}
      <Paper elevation={0} sx={{ p: 3, mb: 3, borderRadius: "12px" }}>
        <CardHeader icon={<PersonAddAlt1OutlinedIcon />} title="Create a User" />

        <form onSubmit={handleSubmit}>
          <Grid container spacing={2.5}>
            <Grid size={{ xs: 12, md: 6 }}>
              <Typography component="label" htmlFor="new-user-name" sx={{ ...labelSx, display: "block" }}>
                Full Name
              </Typography>
              <TextField
                id="new-user-name"
                placeholder="e.g. Priya Sharma"
                value={formData.name}
                onChange={updateField("name")}
                required
                fullWidth
                size="small"
                sx={inputSx}
              />
            </Grid>
            <Grid size={{ xs: 12, md: 6 }}>
              <Typography component="label" htmlFor="new-user-email" sx={{ ...labelSx, display: "block" }}>
                Email Address
              </Typography>
              <TextField
                id="new-user-email"
                type="email"
                placeholder="name@company.com"
                value={formData.email}
                onChange={updateField("email")}
                required
                fullWidth
                size="small"
                sx={inputSx}
              />
            </Grid>
            <Grid size={{ xs: 12, md: 6 }}>
              <Typography component="label" htmlFor="new-user-password" sx={{ ...labelSx, display: "block" }}>
                Temporary Password
              </Typography>
              <TextField
                id="new-user-password"
                type="password"
                placeholder="At least 8 characters"
                value={formData.password}
                onChange={updateField("password")}
                slotProps={{ htmlInput: { minLength: 8 } }}
                required
                fullWidth
                size="small"
                sx={inputSx}
              />
            </Grid>
            <Grid size={{ xs: 12, md: 6 }}>
              <Typography sx={labelSx}>Role</Typography>
              <OptionTiles
                options={ASSIGNABLE_ROLES}
                value={formData.role}
                onChange={(role) => setFormData((current) => ({ ...current, role }))}
              />
            </Grid>
          </Grid>

          <FormFooter note="Share the temporary password with the user securely. Passwords need at least 8 characters.">
            <SubmitButton pending={createUserMutation.isPending}>Create User</SubmitButton>
          </FormFooter>
        </form>
      </Paper>

      {/* Table Card: Registered Users */}
      <Paper elevation={0} sx={{ borderRadius: "12px", overflow: "hidden" }}>
        <TableHeader
          title="Registered Users"
          subtitle={`Showing ${visibleUsers.length} of ${filteredUsers.length} users`}
        />
        <FilterToolbar activeCount={activeFilterCount} onClear={clearFilters}>
          <SearchBox
            value={search}
            placeholder="Search name or email"
            onChange={(value) => {
              setSearch(value);
              resetPaging();
            }}
          />
          <FilterSelect
            label="Role"
            allLabel="All roles"
            options={ROLES}
            value={roleFilter}
            onChange={(value) => {
              setRoleFilter(value);
              resetPaging();
            }}
          />
          <FilterSelect
            label="Status"
            allLabel="Any status"
            options={STATUS_OPTIONS}
            value={statusFilter}
            onChange={(value) => {
              setStatusFilter(value);
              resetPaging();
            }}
          />
        </FilterToolbar>

        <TableContainer>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell sx={{ ...headCellSx, pl: 3 }}>Name</TableCell>
                <TableCell sx={headCellSx}>Email</TableCell>
                <TableCell sx={headCellSx}>Role</TableCell>
                <TableCell sx={headCellSx}>Status</TableCell>
                <TableCell align="right" sx={{ ...headCellSx, pr: 3 }}>Role Action</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              <TableStateRow
                colSpan={5}
                loading={usersQuery.isLoading}
                empty={visibleUsers.length === 0}
                message={users.length === 0 ? "No users found." : "No users match your filters."}
              />
              {!usersQuery.isLoading &&
                visibleUsers.map((user) => {
                  const userId = getUserId(user);
                  const currentRole = String(user.role || "").toUpperCase();
                  const pendingRole = selectedRoles[userId] || currentRole;
                  const roleChanged = pendingRole !== currentRole;
                  const isUpdatingThis =
                    updateRoleMutation.isPending && updateRoleMutation.variables?.userId === userId;
                  const isActive = user.isActive !== false;

                  return (
                    <TableRow key={userId} hover>
                      <TableCell sx={{ ...bodyCellSx, pl: 3 }}>
                        <Box sx={{ display: "flex", alignItems: "center", gap: 1.25 }}>
                          <UserAvatar name={user.name} />
                          <Typography sx={{ fontSize: "13px", fontWeight: 700, color: BRAND.ink }}>
                            {user.name}
                          </Typography>
                        </Box>
                      </TableCell>
                      <TableCell sx={{ ...bodyCellSx, color: "#475569" }}>{user.email}</TableCell>
                      <TableCell sx={bodyCellSx}>
                        <StatusPill label={getRoleLabel(user.role)} tone={roleTone(user.role)} />
                      </TableCell>
                      <TableCell sx={bodyCellSx}>
                        <StatusPill label={isActive ? "Active" : "Inactive"} tone={isActive ? "green" : "slate"} />
                      </TableCell>
                      <TableCell align="right" sx={{ ...bodyCellSx, pr: 3 }}>
                        <Box sx={{ display: "flex", justifyContent: "flex-end", gap: 1 }}>
                          <Select
                            size="small"
                            value={pendingRole}
                            onChange={(event) =>
                              setSelectedRoles((current) => ({
                                ...current,
                                [userId]: event.target.value,
                              }))
                            }
                            aria-label={`Role for ${user.name}`}
                            sx={{ minWidth: 140, textAlign: "left", fontSize: "13px", height: 32 }}
                          >
                            {ROLES.map((role) => (
                              <MenuItem key={role.value} value={role.value} sx={{ fontSize: "13px" }}>
                                {role.label}
                              </MenuItem>
                            ))}
                          </Select>
                          <Button
                            size="small"
                            variant={roleChanged ? "contained" : "outlined"}
                            disabled={!roleChanged || updateRoleMutation.isPending}
                            onClick={() => updateRoleMutation.mutate({ userId, role: pendingRole })}
                            startIcon={isUpdatingThis ? <CircularProgress size={14} color="inherit" /> : null}
                            sx={{ fontSize: "12px", borderRadius: "8px", height: 32, px: 2 }}
                          >
                            Assign
                          </Button>
                        </Box>
                      </TableCell>
                    </TableRow>
                  );
                })}
            </TableBody>
          </Table>
        </TableContainer>

        <LoadMore
          remaining={filteredUsers.length - visibleUsers.length}
          onClick={() => setVisibleCount((c) => c + PAGE_SIZE)}
          label="Load more users"
        />
        {filteredUsers.length <= visibleUsers.length && <Box sx={{ height: 8 }} />}
      </Paper>

      <Snackbar
        open={Boolean(feedback)}
        autoHideDuration={5000}
        onClose={() => setFeedback(null)}
        anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
      >
        {feedback ? (
          <Alert
            severity={feedback.severity}
            variant="filled"
            onClose={() => setFeedback(null)}
            sx={{ borderRadius: "8px" }}
          >
            {feedback.message}
          </Alert>
        ) : undefined}
      </Snackbar>
    </Box>
  );
}
