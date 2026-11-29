import { LocalizationProvider } from "@mui/x-date-pickers/LocalizationProvider";
import { DatePicker } from "@mui/x-date-pickers/DatePicker";
import { AdapterDayjs } from "@mui/x-date-pickers/AdapterDayjs";
import dayjs from "dayjs";
import { Controller } from "react-hook-form";

export default function FormDatePicker({ control, name, rules, format, size = "small" }) {
  return (
    <LocalizationProvider dateAdapter={AdapterDayjs}>
      <Controller
        name={name}
        control={control}
        rules={rules}
        render={({ field, fieldState }) => (
          <DatePicker
            value={field.value ? dayjs(field.value) : null}
            format={format}
            onChange={(value) => field.onChange(value?.isValid() ? value.format("YYYY-MM-DD") : "")}
            slotProps={{
              textField: {
                fullWidth: true,
                size,
                error: Boolean(fieldState.error),
                helperText: fieldState.error?.message,
                sx: {
                  bgcolor: "#FFFFFF",
                  "& .MuiInputBase-root": {
                    bgcolor: "#FFFFFF",
                  },
                  "& .MuiOutlinedInput-root": {
                    borderRadius: "8px",
                    bgcolor: "#FFFFFF",
                    "& input": {
                      backgroundColor: "#FFFFFF",
                    },
                    "& .MuiInputAdornment-root": {
                      backgroundColor: "#FFFFFF",
                    },
                    "&.Mui-focused .MuiOutlinedInput-notchedOutline": {
                      borderColor: "#2563EB",
                    },
                  },
                  "& .MuiInputLabel-root.Mui-focused": { color: "#2563EB" },
                },
              },
              desktopPaper: {
                sx: {
                  border: "1px solid #D1D5DB",
                  borderRadius: "10px",
                  "& .MuiPickersDay-root.Mui-selected": {
                    bgcolor: "#2563EB !important",
                    "&:hover": { bgcolor: "#1D4ED8 !important" },
                  },
                  "& .MuiPickersDay-root:not(.Mui-selected):hover": {
                    bgcolor: "#EFF6FF",
                  },
                  "& .MuiPickersCalendarHeader-label": {
                    color: "#111827",
                    fontWeight: 700,
                  },
                },
              },
              day: {
                sx: {
                  "&.Mui-selected, &.Mui-selected:hover": {
                    bgcolor: "#2563EB !important",
                    color: "#FFF",
                    "&:hover": { bgcolor: "#1D4ED8 !important" },
                  },
                },
              },
              actionBar: {
                sx: {
                  "& .MuiButton-root": {
                    color: "#2563EB",
                    fontWeight: 700,
                    borderRadius: "8px",
                    "&:hover": { bgcolor: "#EFF6FF" },
                  },
                },
              },
            }}
          />
        )}
      />
    </LocalizationProvider>
  );
}
