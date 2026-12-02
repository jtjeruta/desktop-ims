const {
    S3Client,
    PutObjectCommand,
    ListObjectsV2Command,
    GetObjectCommand,
} = require('@aws-sdk/client-s3')

const createClient = () => {
    const credentials =
        process.env.AWS_ACCESS_KEY_ID && process.env.AWS_SECRET_ACCESS_KEY
            ? {
                  accessKeyId: process.env.AWS_ACCESS_KEY_ID,
                  secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
              }
            : undefined

    return new S3Client({
        region: process.env.AWS_REGION || 'ap-northeast-1',
        credentials,
    })
}

const statusFromError = (error) => error.$metadata?.httpStatusCode ?? 500

module.exports.uploadJSONToS3 = async (bucket, key, jsonData) => {
    try {
        const data = await createClient().send(
            new PutObjectCommand({
                Bucket: bucket,
                Key: key,
                Body: JSON.stringify(jsonData),
                ContentType: 'application/json',
            })
        )
        return [200, data]
    } catch (error) {
        console.error('Failed to upload backup: ', error)
        return [statusFromError(error), { message: 'Failed to upload backup.' }]
    }
}

module.exports.listBucketObjects = async (bucket, prefix = '') => {
    try {
        const data = await createClient().send(
            new ListObjectsV2Command({
                Bucket: bucket,
                Prefix: prefix,
            })
        )
        return [200, data.Contents ?? []]
    } catch (error) {
        console.error('Failed to list backups: ', error)
        return [statusFromError(error), { message: 'Failed to list backups.' }]
    }
}

module.exports.getObject = async (bucket, key) => {
    try {
        const data = await createClient().send(
            new GetObjectCommand({
                Bucket: bucket,
                Key: key,
            })
        )
        const jsonData = await data.Body.transformToString()
        return [200, JSON.parse(jsonData)]
    } catch (error) {
        console.error('Failed to read backup: ', error)
        return [statusFromError(error), { message: 'Failed to read backup.' }]
    }
}
