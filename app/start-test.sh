#!/bin/bash

export DATABASE_URL='postgres://ims:ims@postgres:5432/ims_test'
export NODE_ENV='test'
export JWT_SECRET="${JWT_SECRET:-TEST_SECRET}"
export FORGOT_PASSWORD_CODE="${FORGOT_PASSWORD_CODE:-b4d72cb6-b13a-4f19-8b26-b9abe3b7aee0}"
npm run test
