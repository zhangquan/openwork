import { Button, Form, Input, App, Space, Switch } from 'antd';
import { useRouter } from 'next/navigation';
import { useState, useRef, useEffect } from 'react';
import { EditorState, RichUtils, convertToRaw, convertFromRaw } from 'draft-js';
import { Editor } from 'react-draft-wysiwyg';
import { createDocument } from '@/app/actions/documents';
import styles from '../documents/new/page.module.css';
import 'react-draft-wysiwyg/dist/react-draft-wysiwyg.css';
import 'draft-js/dist/Draft.css';

interface DocumentForm {
  title: string;
  content: string;
  fileType?: string;
  tags?: string;
}

export default function ManualDocumentForm() {
  const [form] = Form.useForm();
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const { message } = App.useApp();
  const [isMarkdownMode, setIsMarkdownMode] = useState(false);
  const [content, setContent] = useState('');
  const [editorState, setEditorState] = useState(() => EditorState.createEmpty());
  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    setIsClient(true);
  }, []);

  const generateTitle = (content: string) => {
    if (!content) return '';
    return content.replace(/\n/g, ' ').trim().slice(0, 20) + (content.length > 20 ? '...' : '');
  };

  const handleEditorChange = (newState: EditorState) => {
    setEditorState(newState);
    const contentState = newState.getCurrentContent();
    const rawContent = convertToRaw(contentState);
    const plainText = contentState.getPlainText();
    setContent(JSON.stringify(rawContent));
    
    const currentTitle = form.getFieldValue('title');
    if (!currentTitle || currentTitle.trim() === '') {
      form.setFieldValue('title', generateTitle(plainText));
    }
  };

  const handleMarkdownChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const newContent = e.target.value;
    setContent(newContent);
    
    const currentTitle = form.getFieldValue('title');
    if (!currentTitle || currentTitle.trim() === '') {
      form.setFieldValue('title', generateTitle(newContent));
    }
  };

  const onFinish = async (values: DocumentForm) => {
    setLoading(true);
    try {
      let finalValues = { 
        ...values,
        content: content,
        fileType: isMarkdownMode ? 'markdown' : 'richtext'
      };
      
      if (!values.title || values.title.trim() === '') {
        finalValues.title = generateTitle(isMarkdownMode ? content : editorState.getCurrentContent().getPlainText());
      }

      const data = await createDocument(finalValues);
      if (data.status === 'success') {
        message.success('Document created successfully');
        router.push('/documents');
      }
      else {
        message.error('Failed to create document: ' + data.message);
      }
    } catch (error) {
      message.error('Failed to create document');
    } finally {
      setLoading(false);
    }
  };

  const toolbarOptions = {
    options: ['inline', 'blockType', 'list', 'textAlign', 'link', 'emoji', 'history'],
    inline: {
      options: ['bold', 'italic', 'underline', 'strikethrough', 'monospace'],
    },
    blockType: {
      options: ['Normal', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'Blockquote', 'Code'],
    },
    list: {
      options: ['unordered', 'ordered'],
    },
  };

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <h1>Create Document</h1>
        <Switch
          checked={isMarkdownMode}
          onChange={setIsMarkdownMode}
          checkedChildren="Markdown"
          unCheckedChildren="Rich Text"
        />
      </div>

      <Form
        form={form}
        layout="vertical"
        onFinish={onFinish}
        className={styles.form}
      >
        <Form.Item
          label="Title"
          name="title"
        >
          <Input placeholder="Enter document title (optional, will be generated from content)" />
        </Form.Item>

        <div className={styles.editorWrapper}>
          <div className={styles.editorContainer}>
            {isMarkdownMode ? (
              <Input.TextArea
                value={content}
                onChange={handleMarkdownChange}
                placeholder="Enter document content in Markdown"
                rows={15}
                className={styles.markdownEditor}
              />
            ) : (
              <div className={styles.richEditor}>
                {isClient && (
                  <Editor
                    editorState={editorState}
                    onEditorStateChange={handleEditorChange}
                    toolbar={toolbarOptions}
                    placeholder="Enter document content..."
                    editorClassName={styles.editor}
                    toolbarClassName={styles.toolbar}
                    wrapperClassName={styles.wrapper}
                  />
                )}
              </div>
            )}
          </div>
        </div>

        <Form.Item label="Tags" name="tags">
          <Input placeholder="Enter tags, separated by commas" />
        </Form.Item>

        <Form.Item>
          <Space>
            <Button type="primary" htmlType="submit" loading={loading}>
              Create
            </Button>
            <Button onClick={() => router.push('/documents')}>Cancel</Button>
          </Space>
        </Form.Item>
      </Form>
    </div>
  );
} 