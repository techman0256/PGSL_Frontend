import { LocalizationProvider } from "@mui/x-date-pickers/LocalizationProvider";
import { TimePicker } from "@mui/x-date-pickers/TimePicker";
import { AdapterDayjs } from "@mui/x-date-pickers/AdapterDayjs";
import dayjs from "dayjs";
import { Controller } from "react-hook-form";

export default function FormTimePicker({ control, name, rules, size = "small" }) {
  return (
    <LocalizationProvider dateAdapter={AdapterDayjs}>
      <Controller
        name={name}
        control={control}
        rules={rules}
        render={({ field, fieldState }) => (
          <TimePicker
            ampm={false}
            value={field.value ? dayjs(`2000-01-01T${field.value}`) : null}
            onChange={(value) => field.onChange(value?.isValid() ? value.format("HH:mm") : "")}
            slotProps={{
              textField: {
                fullWidth: true,
                size,
                error: Boolean(fieldState.error),
                helperText: fieldState.error?.message,
                sx: {
                  "& .MuiOutlinedInput-root": {
                    borderRadius: "8px",
                    bgcolor: "#FFF",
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
                  "& .MuiClock-pin, & .MuiClockPointer-root": { bgcolor: "#2563EB !important" },
                  "& .MuiClockPointer-thumb": { borderColor: "#2563EB !important" },
                  "& .MuiClockNumber-root.Mui-selected": {
                    color: "#FFF !important",
                    bgcolor: "#2563EB !important",
                  },
                  "& .MuiClockNumber-root:not(.Mui-selected):hover": {
                    bgcolor: "#EFF6FF",
                  },
                },
              },
              clockNumber: {
                sx: {
                  "&.Mui-selected": {
                    color: "#FFF !important",
                    bgcolor: "#2563EB !important",
                  },
                  "&:hover": { bgcolor: "#EFF6FF" },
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
