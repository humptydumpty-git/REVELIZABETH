-- Raise the cover-image size limit from 5 MB to 10 MB.
-- Book-cover photos taken on modern phones routinely exceed 5 MB, which made
-- uploads fail in the Editor Studio. The studio enforces the same 10 MB limit
-- (COVER_LIMIT in src/admin.js). No rows are changed.
update storage.buckets
set file_size_limit = 10485760
where id = 'ministry-covers';
